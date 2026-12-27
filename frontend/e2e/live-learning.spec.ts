import { test, expect } from '@playwright/test'

let session: string
let concept: string

test.beforeAll(async ({ browser }) => {
  const context = await browser.newContext()

  try {
    const page = await context.newPage()

    await page.goto('/')

    const fixture = await page.evaluate(async () => {
      const learningModule = '/src/services/api/learning.ts'
      const engineModule = '/src/services/api/learning-engine.ts'

      const { learningApi } = await import(learningModule)
      const { learningEngineApi } = await import(engineModule)

      const learner = await learningApi.createSession('linux-fundamentals')

      const diagnostic = await learningApi.startDiagnostic(learner.id)

      if (diagnostic.questions.length !== 24) {
        throw new Error('Unexpected diagnostic question count')
      }

      for (const [index, question] of diagnostic.questions.entries()) {
        const receipt = await learningApi.submitAnswer({
          session_id: learner.id,
          question_id: question.id,
          selected_index: index % question.options.length,
          confidence: index % 2 === 0 ? 0.3 : 0.8,
        })

        if (!receipt.accepted) {
          throw new Error('Diagnostic answer rejected')
        }
      }

      const result = await learningApi.getResults(learner.id)

      if (!result.completed || result.answered !== 24) {
        throw new Error('Diagnostic fixture incomplete')
      }

      const progress = await learningEngineApi.getProgress(learner.id)

      const nextConcept = progress.next_concept_id

      if (!nextConcept) {
        throw new Error('No recommended concept')
      }

      const assessment = await learningEngineApi.startMastery(
        learner.id,
        nextConcept,
      )

      return {
        session: learner.id,
        concept: nextConcept,
        attempt: assessment.attempt_id,
        diagnosticScore: result.score,
      }
    })

    session = fixture.session
    concept = fixture.concept

    console.log('Independent learner fixture:', fixture)
  } finally {
    await context.close()
  }
})

test.describe('Live learning engine integration', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('frontend validates live learning roadmap', async ({ page }) => {
    const path = await page.evaluate(async (sessionId) => {
      const modulePath = '/src/services/api/learning-engine.ts'
      const { learningEngineApi } = await import(modulePath)

      return learningEngineApi.getLearningPath(sessionId)
    }, session)

    expect(path.session_id).toBe(session)
    expect(path.topic_id).toBe('linux-fundamentals')
    expect(path.steps.length).toBeGreaterThan(0)

    console.log('Validated roadmap steps:', path.steps.length)
  })

  test('frontend validates verified learner progress', async ({ page }) => {
    const progress = await page.evaluate(async (sessionId) => {
      const modulePath = '/src/services/api/learning-engine.ts'
      const { learningEngineApi } = await import(modulePath)

      return learningEngineApi.getProgress(sessionId)
    }, session)

    expect(progress.session_id).toBe(session)
    expect(progress.diagnostic_completed).toBe(true)
    expect(progress.total_concepts).toBe(8)
    expect(progress.mastered_count).toBe(0)
    expect(progress.diagnostic_answered).toBe(24)
    expect(progress.active_attempt_id).toBeTruthy()

    expect(progress.mastery_percentage).toBeCloseTo(
      (progress.mastered_count / progress.total_concepts) * 100,
    )

    console.log('Verified mastery:', progress.mastery_percentage)
  })

  test('curated tutor response passes frontend validation', async ({ page }) => {
    const result = await page.evaluate(
      async (input) => {
        const modulePath = '/src/services/api/learning-engine.ts'
        const { learningEngineApi } = await import(modulePath)

        return learningEngineApi.explain(input)
      },
      {
        session_id: session,
        concept_id: concept,
        use_ai: false,
      },
    )

    expect(result.source).toBe('curated')
    expect(result.concept_id).toBe(concept)
    expect(result.content.explanation.length).toBeGreaterThan(0)
    expect(result.mastery_verified).toBe(false)

    console.log('Curated tutor validated')
  })

  test('real Qwen explanation passes frontend validation', async ({ page }) => {
    test.setTimeout(120000)

    const result = await page.evaluate(
      async (input) => {
        const modulePath = '/src/services/api/learning-engine.ts'
        const { learningEngineApi } = await import(modulePath)

        return learningEngineApi.explain(input)
      },
      {
        session_id: session,
        concept_id: concept,
        use_ai: true,
      },
    )

    console.log(
      JSON.stringify(
        {
          source: result.source,
          generation: result.generation,
          fallback: result.fallback_reason,
          explanation: result.content.explanation,
        },
        null,
        2,
      ),
    )

    expect(result.source).toBe('local_ai')
    expect(result.generation?.model).toBe('qwen3.5:4b')
    expect(result.content.explanation.length).toBeGreaterThan(0)
    expect(result.mastery_verified).toBe(false)
  })

  test('existing mastery attempt survives browser reload', async ({ page }) => {
    async function recover() {
      return page.evaluate(
        async (input) => {
          const modulePath = '/src/services/api/learning-engine.ts'
          const { learningEngineApi } = await import(modulePath)

          const progress = await learningEngineApi.getProgress(input.session)

          const active = progress.attempts.find(
            (attempt: { attempt_id: string; concept_id: string; status: string }) =>
              attempt.attempt_id === progress.active_attempt_id &&
              attempt.concept_id === input.concept &&
              attempt.status === 'active',
          )

          if (!active) {
            throw new Error('Expected existing active test attempt')
          }

          const assessment = await learningEngineApi.startMastery(input.session, input.concept)

          if (assessment.attempt_id !== active.attempt_id) {
            throw new Error('Existing mastery attempt was replaced')
          }

          return assessment
        },
        { session, concept },
      )
    }

    const before = await recover()

    expect(before.questions).toHaveLength(5)

    await page.reload()

    const after = await recover()

    expect(after.attempt_id).toBe(before.attempt_id)
    expect(after.questions).toEqual(before.questions)

    console.log('Recovered mastery attempt:', after.attempt_id)
  })
})
