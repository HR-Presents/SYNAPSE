import { test, expect } from '@playwright/test'

const session = '9e9680d5-fca1-4aa2-8aa4-403138337c45'
const concept = 'linux.filesystem'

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
    expect(progress.mastered_count).toBeGreaterThanOrEqual(1)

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
