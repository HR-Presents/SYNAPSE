import { AskSynapse, EvaluationDashboard } from './features/studio/StudyStudio'
import { VerifiedProgress } from './features/adaptive/VerifiedProgress'
import { AdaptiveLearningPlan } from './features/adaptive/AdaptiveLearningPlan'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  Search,
  X,
  ChartNoAxesCombined,
  ClipboardCheck,
  History,
  Layers,
  LayoutDashboard,
  LibraryBig,
  Menu,
  Network,
  NotebookPen,
  Target,
} from 'lucide-react'
import { SynapseLogo } from './components/ui/SynapseLogo'
import { KnowledgeCore } from './components/ui/KnowledgeCore'
import { WorkspaceErrorBoundary } from './components/ui/WorkspaceErrorBoundary'
import { domains, searchDomains, subjects, type Subject } from './features/topics/catalog'
import { loadAssessmentHistory } from './features/diagnostics/assessment-history'
import { loadAssessmentDraft } from './features/diagnostics/assessment-storage'
import { getStudySummary } from './features/learning-library/study-summary'
import { getLessons, resolveCurriculumTopic } from './features/learning-library/curriculum'
import { loadStudyState } from './features/learning-library/study-storage'
import { IntelligenceErrorBoundary } from './features/intelligence/IntelligenceErrorBoundary'
import type { IntelligenceView } from './features/intelligence/IntelligenceNavigation'
import './App.css'
import './styles/brand.css'
import './styles/product-workspace.css'
import './styles/unified-shell.css'
import './styles/student-product.css'
import './styles/synapse-experience.css'
import './styles/accessibility.css'

const LazyLessonReader = lazy(() =>
  import('./features/learning-library/LessonReader').then((module) => ({
    default: module.LessonReader,
  })),
)
const LazyLiveDiagnosticWorkflow = lazy(() =>
  import('./features/diagnostics/LiveDiagnosticWorkflow').then((module) => ({
    default: module.LiveDiagnosticWorkflow,
  })),
)
const LazyIntelligenceWorkspace = lazy(() =>
  import('./features/intelligence/IntelligenceWorkspace').then((module) => ({
    default: module.IntelligenceWorkspace,
  })),
)

const navigation = [
  {
    title: 'Workspace',
    items: [
      { label: 'Overview', Icon: LayoutDashboard },
      { label: 'My subjects', Icon: LibraryBig },
      { label: 'My progress', Icon: ChartNoAxesCombined },
    ],
  },
  {
    title: 'Understand',
    items: [
      { label: 'Assessment', Icon: ClipboardCheck },
      { label: 'Concept explorer', Icon: Layers },
      { label: 'Knowledge map', Icon: Network },
      { label: 'Mistake journal', Icon: BookOpen },
      { label: 'Assessment history', Icon: History },
    ],
  },
  {
    title: 'Improve',
    items: [
      { label: 'Learning plan', Icon: Target },
      { label: 'My notebook', Icon: NotebookPen },
      { label: 'Ask SYNAPSE', Icon: BookOpen },
      { label: 'Learning evidence', Icon: ChartNoAxesCombined },
    ],
  },
] as const

type Page = (typeof navigation)[number]['items'][number]['label']
type Workspace =
  | { kind: 'assessment'; subject: Subject; newAttempt: boolean }
  | {
      kind: 'learning'
      subject: Subject
      conceptId?: string
    }
type Destination = { page: Page; subject: Subject | null; workspace?: Workspace }

const available = subjects.filter((subject) => subject.status === 'available')

function subjectProgress(subject: Subject) {
  const canonical = resolveCurriculumTopic(subject.id) ?? subject.id
  return {
    subject,
    canonical,
    study: getStudySummary(canonical),
    draft: loadAssessmentDraft(canonical),
    history: loadAssessmentHistory(canonical),
  }
}

function WorkspaceLoading({ onExit }: { onExit: () => void }) {
  return (
    <section className="student-empty" aria-label="Loading workspace">
      <p role="status">Preparing your workspace...</p>
      <button className="secondary-button" onClick={onExit}>
        Return to workspace
      </button>
    </section>
  )
}

const navigationStorageKey = 'synapse:workspace-navigation:v1'

type SavedNavigation = {
  page: Page
  subjectId: string | null
  sessionId: string | null
  workspaceKind: 'assessment' | 'learning' | null
  conceptId?: string
}

function loadNavigation(): SavedNavigation | null {
  try {
    const raw = localStorage.getItem(navigationStorageKey)
    if (!raw) return null

    const value = JSON.parse(raw) as SavedNavigation

    const validPage = navigation.some((group) =>
      group.items.some((item) => item.label === value.page),
    )

    if (!validPage) return null

    if (value.subjectId !== null && !available.some((subject) => subject.id === value.subjectId)) {
      return null
    }

    return {
      page: value.page,
      subjectId: value.subjectId,
      sessionId: typeof value.sessionId === 'string' ? value.sessionId : null,
      workspaceKind:
        value.workspaceKind === 'assessment' || value.workspaceKind === 'learning'
          ? value.workspaceKind
          : null,
      conceptId: typeof value.conceptId === 'string' ? value.conceptId : undefined,
    }
  } catch {
    return null
  }
}

function recoverWorkspace(saved: SavedNavigation | null): Workspace | null {
  if (!saved?.subjectId) return null

  const subject = available.find((item) => item.id === saved.subjectId)

  if (!subject) return null

  if (saved.workspaceKind === 'assessment') {
    const canonical = resolveCurriculumTopic(subject.id) ?? subject.id
    const draft = loadAssessmentDraft(canonical)

    if (draft.status !== 'ready') return null

    return {
      kind: 'assessment',
      subject,
      newAttempt: false,
    }
  }

  if (saved.workspaceKind === 'learning') {
    return {
      kind: 'learning',
      subject,
    }
  }

  return null
}

function App() {
  const [restored] = useState(loadNavigation)
  const [page, setPage] = useState<Page>(restored?.page ?? 'Overview')
  const [query, setQuery] = useState('')
  const [domainFilter, setDomainFilter] = useState('all')
  const [menuOpen, setMenuOpen] = useState(false)
  const [compactNavigation, setCompactNavigation] = useState(
    () => window.matchMedia('(max-width: 760px)').matches,
  )
  const drawerOpen = compactNavigation && menuOpen
  const drawerRef = useRef<HTMLElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const drawerWasOpen = useRef(false)
  const drawerExit = useRef<'menu' | 'content'>('menu')
  const [selectedTopic, setSelectedTopic] = useState<Subject | null>(
    () => available.find((subject) => subject.id === restored?.subjectId) ?? null,
  )
  const [workspace, setWorkspace] = useState<Workspace | null>(() => recoverWorkspace(restored))
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(true)
  const [pending, setPending] = useState<Destination | null>(null)
  const [notice, setNotice] = useState('')
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(
    restored?.sessionId ?? null,
  )
  const [graphSelection, setGraphSelection] = useState<string | null>(null)
  const [motionEnabled, setMotionEnabled] = useState(
    () => !(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false),
  )
  const mainRef = useRef<HTMLElement>(null)
  const startButtonRef = useRef<HTMLButtonElement>(null)
  const learnButtonRef = useRef<HTMLButtonElement>(null)
  const previousWorkspace = useRef<Workspace['kind'] | null>(null)

  useEffect(() => {
    if (workspace?.kind === 'assessment') {
      previousWorkspace.current = 'assessment'
      mainRef.current?.focus()
    } else if (workspace?.kind === 'learning') {
      previousWorkspace.current = 'learning'
    } else if (previousWorkspace.current) {
      const target = previousWorkspace.current === 'learning' ? learnButtonRef : startButtonRef
      if (target.current) target.current.focus()
      else mainRef.current?.focus()
      previousWorkspace.current = null
    }
  }, [workspace])

  useEffect(() => {
    const compact = window.matchMedia('(max-width: 760px)')
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onViewportChange = (event: MediaQueryListEvent) => {
      if (event.matches && drawerRef.current?.contains(document.activeElement)) {
        menuButtonRef.current?.focus()
      }
      setCompactNavigation(event.matches)
      if (!event.matches) setMenuOpen(false)
    }
    const onMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMotionEnabled(false)
    }
    compact.addEventListener('change', onViewportChange)
    motion.addEventListener('change', onMotionChange)
    return () => {
      compact.removeEventListener('change', onViewportChange)
      motion.removeEventListener('change', onMotionChange)
    }
  }, [])

  useEffect(() => {
    if (!drawerOpen) {
      if (drawerWasOpen.current) {
        if (drawerExit.current === 'content' || !compactNavigation) {
          mainRef.current?.focus()
        } else {
          menuButtonRef.current?.focus()
        }
        drawerWasOpen.current = false
      }
      return
    }
    drawerWasOpen.current = true
    drawerExit.current = 'menu'
    const focusable = () =>
      Array.from(
        drawerRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], select:not([disabled]), input:not([disabled])',
        ) ?? [],
      ).filter((element) => element.tabIndex >= 0)
    focusable()[0]?.focus()
    const keepFocus = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setMenuOpen(false)
        return
      }
      if (event.key !== 'Tab') return
      const items = focusable()
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (!items.includes(active as HTMLElement) ||
          (event.shiftKey ? active === first : active === last)) {
        event.preventDefault()
        const target = event.shiftKey ? last : first
        target?.focus()
      }
    }
    window.addEventListener('keydown', keepFocus)
    return () => window.removeEventListener('keydown', keepFocus)
  }, [drawerOpen, compactNavigation])

  useEffect(() => {
    const navigationState: SavedNavigation = {
      page,
      subjectId: selectedTopic?.id ?? null,
      sessionId: selectedAttemptId,
      workspaceKind: workspace?.kind ?? null,
      conceptId: workspace?.kind === 'learning' ? workspace.conceptId : undefined,
    }

    try {
      localStorage.setItem(navigationStorageKey, JSON.stringify(navigationState))
    } catch {
      // Existing assessment and study storage remain independent.
    }
  }, [page, selectedTopic, selectedAttemptId, workspace])

  const progress = available.map(subjectProgress)
  const selected = progress.find((item) => item.subject.id === selectedTopic?.id)
  const records = progress
    .flatMap(({ subject, canonical, history }) =>
      history.status === 'ready'
        ? history.attempts.map((attempt) => ({ subject, canonical, attempt }))
        : [],
    )
    .sort((a, b) => b.attempt.completedAt.localeCompare(a.attempt.completedAt))
  const verifiedSessions = records
    .filter(
      (record, index, all) =>
        all.findIndex(
          (item) => item.attempt.result.session_id === record.attempt.result.session_id,
        ) === index,
    )
    .map((record) => ({
      sessionId: record.attempt.result.session_id,
      topicId: record.canonical,
      title: record.subject.title,
    }))

  function resumeVerifiedSession(sessionId: string, conceptId?: string) {
    const record = records.find((item) => item.attempt.result.session_id === sessionId)

    if (!record) return

    if (conceptId) {
      try {
        localStorage.setItem(
          `synapse:adaptive-navigation:v1:${record.canonical}:${sessionId}`,
          JSON.stringify({
            tutorConcept: null,
            masteryConcept: conceptId,
          }),
        )
      } catch {
        // The roadmap still exposes backend active-attempt recovery.
      }
    }

    openEvidence(record.subject, sessionId, 'Learning plan')
  }

  const latestRecord = records[0]
  const subjectRecords = records.filter((record) => record.subject.id === selectedTopic?.id)
  const currentRecord =
    subjectRecords.find((record) => record.attempt.result.session_id === selectedAttemptId) ??
    subjectRecords[0]
  const incomplete = progress.filter(
    ({ draft }) => draft.status === 'ready' && draft.draft.phase !== 'completed',
  )
  const studied = progress.filter(({ study }) => study?.started)
  const finishedLessons = progress.reduce((sum, item) => sum + (item.study?.completed ?? 0), 0)
  const totalLessons = progress.reduce((sum, item) => sum + (item.study?.total ?? 0), 0)
  const lessonPercent = totalLessons > 0 ? Math.round((finishedLessons / totalLessons) * 100) : 0
  const activePage =
    workspace?.kind === 'assessment'
      ? 'Assessment'
      : workspace?.kind === 'learning'
        ? 'My subjects'
        : page
  const resumeDraft = selected?.draft.status === 'ready' ? selected.draft.draft : null
  const canRetake =
    resumeDraft?.phase === 'completed' &&
    subjectRecords.some(
      (record) => record.attempt.result.session_id === resumeDraft.assessment.session_id,
    )

  function applyDestination(destination: Destination) {
    if (destination.subject?.id !== selectedTopic?.id) {
      setSelectedAttemptId(null)
      setGraphSelection(null)
    }
    setSelectedTopic(destination.subject)
    setPage(destination.page)
    setWorkspace(destination.workspace ?? null)
    setBusy(false)
    setSaved(true)
    setPending(null)
    setNotice('')
    setMenuOpen(false)
    window.scrollTo(0, 0)
  }

  function go(destination: Destination) {
    if (busy) {
      setNotice('Please wait for the assessment request to finish. Your responses are protected.')
      return
    }
    if (workspace && !saved) {
      setPending(destination)
      return
    }
    applyDestination(destination)
  }

  function navigate(next: Page) {
    if (drawerOpen) {
      drawerExit.current = 'content'
      setMenuOpen(false)
    }
    go({ page: next, subject: selectedTopic })
  }

  function launchLearning(subject: Subject, conceptId?: string) {
    go({ page, subject, workspace: { kind: 'learning', subject, conceptId } })
  }

  function launchAssessment(subject: Subject, newAttempt = false) {
    go({ page, subject, workspace: { kind: 'assessment', subject, newAttempt } })
  }

  function closeWorkspace() {
    go({ page, subject: selectedTopic })
  }

  function openEvidence(subject: Subject, sessionId: string, view: Page) {
    setWorkspace(null)
    setBusy(false)
    setSaved(true)
    setSelectedAttemptId(sessionId)
    setGraphSelection(null)
    setSelectedTopic(subject)
    setPage(view)
  }

  function changeIntelligenceView(view: IntelligenceView, conceptId?: string) {
    setGraphSelection(conceptId ?? null)
    setPage(
      view === 'graph'
        ? 'Knowledge map'
        : view === 'answers'
          ? 'Mistake journal'
          : 'Concept explorer',
    )
  }

  const view =
    page === 'Knowledge map' ? 'graph' : page === 'Mistake journal' ? 'answers' : 'overview'
  const filteredDomains = searchDomains(query, domainFilter)
  const visibleCount = filteredDomains.reduce(
    (count, domain) =>
      count + domain.subjects.filter((subject) => subject.status === 'available').length,
    0,
  )

  return (
    <div
      className={`app-shell product-workspace unified-app ${motionEnabled ? '' : 'motion-paused'}`}
    >
      <a
        className="skip-link"
        href="#main"
        inert={drawerOpen}
        onClick={(event) => {
          event.preventDefault()
          mainRef.current?.focus()
        }}
      >
        Skip to content
      </a>
      {drawerOpen && (
        <div
          className="navigation-overlay"
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <aside
        className="unified-sidebar"
        data-open={drawerOpen}
        id="workspace-navigation"
        ref={drawerRef}
        role={drawerOpen ? 'dialog' : undefined}
        aria-modal={drawerOpen ? true : undefined}
        aria-label={drawerOpen ? 'Workspace navigation' : undefined}
        inert={compactNavigation && !drawerOpen}
      >
        <div className="unified-brand">
          <SynapseLogo />
          <button
            className="navigation-close"
            aria-label="Close navigation menu"
            onClick={() => setMenuOpen(false)}
          >
            <X size={21} aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Main navigation">
          {navigation.map((group) => (
            <div className="unified-nav-group" key={group.title}>
              <p>{group.title}</p>
              {group.items.map(({ label, Icon }) => (
                <button
                  key={label}
                  type="button"
                  aria-current={activePage === label ? 'page' : undefined}
                  onClick={() => navigate(label)}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="unified-credit">
          <span>Built by</span>
          <strong>HR-Presents</strong>
        </div>
      </aside>
      <div className="unified-body" inert={drawerOpen}>
        <header className="app-header">
          <button
            type="button"
            className="unified-menu"
            ref={menuButtonRef}
            aria-label="Toggle navigation"
            aria-expanded={drawerOpen}
            aria-controls="workspace-navigation"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Menu size={20} />
          </button>
          <span className="workspace-mode">
            <span>Workspace</span>
            <ChevronRight size={14} aria-hidden="true" />
            <strong>{workspace?.kind === 'learning' ? 'Lessons' : activePage}</strong>
          </span>
          <select
            aria-label="Current subject"
            value={selectedTopic?.id ?? ''}
            onChange={(event) => {
              const subject = available.find((item) => item.id === event.target.value) ?? null
              go({
                page: workspace ? activePage : page,
                subject,
                workspace:
                  workspace?.kind === 'learning' && subject
                    ? { kind: 'learning', subject }
                    : undefined,
              })
            }}
          >
            <option value="">Choose subject</option>
            {available.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.title}
              </option>
            ))}
          </select>
          <button
            className="motion-control"
            type="button"
            aria-pressed={motionEnabled}
            onClick={() => setMotionEnabled((enabled) => !enabled)}
          >
            Motion: {motionEnabled ? 'on' : 'off'}
          </button>
        </header>
        <main id="main" className="main-content" ref={mainRef} tabIndex={-1}>
          {notice && (
            <p className="student-alert" role="status">
              {notice}
            </p>
          )}
          {pending && (
            <section className="student-alert" role="alert" aria-label="Unsaved progress">
              <strong>Recent changes could not be saved.</strong>
              <p>
                Stay here to protect your work, or leave knowing the latest changes might be lost.
              </p>
              <div className="student-actions">
                <button className="primary-button" onClick={() => setPending(null)}>
                  Stay here
                </button>
                <button className="secondary-button" onClick={() => applyDestination(pending)}>
                  Leave anyway
                </button>
              </div>
            </section>
          )}
          {workspace?.kind === 'learning' ? (
            <WorkspaceErrorBoundary
              key={`learning:${workspace.subject.id}`}
              mode="learning"
              onExit={closeWorkspace}
            >
              <Suspense fallback={<WorkspaceLoading onExit={closeWorkspace} />}>
                <LazyLessonReader
                  key={`${workspace.subject.id}:${workspace.conceptId ?? ''}`}
                  topicId={resolveCurriculumTopic(workspace.subject.id) ?? workspace.subject.id}
                  initialConceptId={workspace.conceptId}
                  onSaveStatus={setSaved}
                  onExit={closeWorkspace}
                  onAssessment={() => launchAssessment(workspace.subject)}
                />
              </Suspense>
            </WorkspaceErrorBoundary>
          ) : workspace?.kind === 'assessment' ? (
            <WorkspaceErrorBoundary
              key={`assessment:${workspace.subject.id}`}
              mode="assessment"
              onExit={closeWorkspace}
            >
              <Suspense fallback={<WorkspaceLoading onExit={closeWorkspace} />}>
                <LazyLiveDiagnosticWorkflow
                  key={`${workspace.subject.id}:${workspace.newAttempt}`}
                  topicId={workspace.subject.id}
                  topicTitle={workspace.subject.title}
                  motionEnabled={motionEnabled}
                  newAttempt={workspace.newAttempt}
                  onBusyChange={setBusy}
                  onSaveStatus={setSaved}
                  onOpenIntelligence={(sessionId) =>
                    openEvidence(workspace.subject, sessionId, 'Knowledge map')
                  }
                  onExit={closeWorkspace}
                />
              </Suspense>
            </WorkspaceErrorBoundary>
          ) : (
            <>
              {page === 'Ask SYNAPSE' && (
                <AskSynapse
                  key={selectedTopic?.id ?? 'all'}
                  subjects={available}
                  selected={selectedTopic}
                  sessions={verifiedSessions}
                />
              )}
              {page === 'Learning evidence' && (
                <EvaluationDashboard sessions={verifiedSessions} />
              )}
              {page === 'Overview' && (
                <>
                  <div className="student-heading">
                    <h1>Your learning journey</h1>
                    <p>Pick up where you left off and make your next study session count.</p>
                  </div>
                  <section className="student-hero">
                    <div className="student-hero-copy">
                      <h2>
                        {incomplete[0]
                          ? 'Finish what you started.'
                          : studied[0]
                            ? 'Keep building your knowledge.'
                            : 'Build understanding, not just scores.'}
                      </h2>
                      <p>
                        {incomplete[0]
                          ? `Your ${incomplete[0].subject.title} assessment is saved.`
                          : studied[0]
                            ? `Continue ${studied[0].subject.title}: ${studied[0].study?.currentConcept}.`
                            : 'Discover your strengths and build deeper understanding.'}
                      </p>
                      <button
                        className="primary-button"
                        onClick={() =>
                          incomplete[0]
                            ? launchAssessment(incomplete[0].subject)
                            : studied[0]
                              ? launchLearning(studied[0].subject)
                              : navigate('My subjects')
                        }
                      >
                        {incomplete[0]
                          ? 'Resume assessment'
                          : studied[0]
                            ? 'Continue learning'
                            : 'Explore subjects'}{' '}
                        <ArrowRight size={18} />
                      </button>
                    </div>
                    <div className="student-sphere">
                      <KnowledgeCore motionEnabled={motionEnabled} />
                    </div>
                  </section>
                  <div className="student-stats">
                    <article>
                      <BookOpen size={21} />
                      <div>
                        <span>Lessons completed</span>
                        <strong>
                          {finishedLessons}
                          <small> / {totalLessons}</small>
                        </strong>
                      </div>
                    </article>
                    <article>
                      <ClipboardCheck size={21} />
                      <div>
                        <span>Completed assessments</span>
                        <strong>{records.length}</strong>
                      </div>
                    </article>
                    <article>
                      <Target size={21} />
                      <div>
                        <span>Subjects started</span>
                        <strong>
                          {studied.length}
                          <small> / {available.length}</small>
                        </strong>
                      </div>
                    </article>
                  </div>
                  <div className="student-overview-grid">
                    <section className="student-card">
                      <div className="student-section-title">
                        <h2>Continue studying</h2>
                        <button className="student-link" onClick={() => navigate('My progress')}>
                          View progress <ArrowRight size={15} />
                        </button>
                      </div>
                      {studied.length ? (
                        studied.slice(0, 4).map(({ subject, study }) => (
                          <div className="student-list-row" key={subject.id}>
                            <div>
                              <strong>{subject.title}</strong>
                              <p>{study?.currentConcept}</p>
                              <progress
                                value={study?.percentage ?? 0}
                                max={100}
                                aria-label={`${subject.title} progress`}
                              />
                            </div>
                            <button
                              className="secondary-button"
                              onClick={() => launchLearning(subject)}
                            >
                              Resume
                            </button>
                          </div>
                        ))
                      ) : (
                        <div className="start-learning-empty">
                          <BookOpen size={30} aria-hidden="true" />
                          <h3>Start with a subject you enjoy</h3>
                          <p>Open any course and study at your own pace.</p>
                          <button
                            className="secondary-button"
                            onClick={() => navigate('My subjects')}
                          >
                            Browse courses <ArrowRight size={16} aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </section>
                    <section className="student-card student-focus">
                      <h2>Understand your results</h2>
                      {latestRecord ? (
                        <>
                          <div className="student-score">
                            {Math.round(latestRecord.attempt.result.score * 100)}%
                          </div>
                          <strong>{latestRecord.subject.title}</strong>
                          <p>Latest completed diagnostic</p>
                          <button
                            className="primary-button"
                            onClick={() =>
                              openEvidence(
                                latestRecord.subject,
                                latestRecord.attempt.result.session_id,
                                'Learning plan',
                              )
                            }
                          >
                            Make a learning plan <ArrowRight size={16} />
                          </button>
                        </>
                      ) : (
                        <>
                          <p>Take a short diagnostic to discover what to focus on first.</p>
                          <button
                            className="secondary-button"
                            onClick={() => navigate('Assessment')}
                          >
                            Open assessment <ArrowRight size={16} />
                          </button>
                        </>
                      )}
                    </section>
                  </div>
                  <section className="overview-domains">
                    <div className="student-section-title">
                      <div>
                        <h2>Explore by interest</h2>
                        <p>All {available.length} subjects are available to study.</p>
                      </div>
                      <button
                        className="student-link"
                        onClick={() => {
                          setDomainFilter('all')
                          setQuery('')
                          navigate('My subjects')
                        }}
                      >
                        View all subjects <ArrowRight size={15} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="domain-shortcuts">
                      {domains.map((domain) => (
                        <button
                          key={domain.id}
                          className="domain-shortcut"
                          onClick={() => {
                            setQuery('')
                            setDomainFilter(domain.id)
                            navigate('My subjects')
                          }}
                        >
                          <span className={`student-subject-icon tone-${domain.color}`}>
                            <domain.icon size={22} aria-hidden="true" />
                          </span>
                          <span>
                            <strong>{domain.title}</strong>
                            <small>
                              {
                                domain.subjects.filter((subject) => subject.status === 'available')
                                  .length
                              }{' '}
                              subjects
                            </small>
                          </span>
                          <ChevronRight size={16} aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </section>
                </>
              )}
              {page === 'My subjects' && (
                <section className="student-page" id="domains">
                  <div className="student-heading">
                    <h1>My subjects</h1>
                    <p>Choose a subject to view lessons and assess your understanding.</p>
                  </div>
                  <div className="student-toolbar">
                    <div className="subject-search-field">
                      <Search size={19} aria-hidden="true" />
                      <input
                        className="student-search"
                        type="search"
                        aria-label="Search subjects"
                        placeholder="Search by subject or skill"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                      />
                    </div>
                    <select
                      aria-label="Subject category"
                      value={domainFilter}
                      onChange={(event) => setDomainFilter(event.target.value)}
                    >
                      <option value="all">All categories</option>
                      {domains.map((domain) => (
                        <option key={domain.id} value={domain.id}>
                          {domain.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="library-summary">
                    <span aria-live="polite">
                      {visibleCount} of {available.length} subjects
                    </span>
                    {(query || domainFilter !== 'all') && (
                      <button
                        className="student-link"
                        onClick={() => {
                          setQuery('')
                          setDomainFilter('all')
                        }}
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                  {filteredDomains.map((domain) => (
                    <section className="student-domain" key={domain.id}>
                      <h2>{domain.title}</h2>
                      <div className="student-grid">
                        {domain.subjects
                          .filter((subject) => subject.status === 'available')
                          .map((subject) => {
                            const item = progress.find((entry) => entry.subject.id === subject.id)
                            const study = item?.study
                            const draft = item?.draft.status === 'ready' ? item.draft.draft : null
                            const assessmentLabel =
                              draft?.phase === 'answering'
                                ? 'Resume assessment'
                                : draft
                                  ? 'Open assessment'
                                  : 'Start assessment'
                            const lessonLabel = study?.finished
                              ? 'Review lessons'
                              : study?.started
                                ? 'Resume learning'
                                : 'Open subject'
                            return (
                              <article className="student-card student-subject" key={subject.id}>
                                <div className="subject-card-top">
                                  <span className={`student-subject-icon tone-${domain.color}`}>
                                    <domain.icon size={24} aria-hidden="true" />
                                  </span>
                                  <span className="subject-course-length">
                                    <BookOpen size={14} aria-hidden="true" />{' '}
                                    {study?.total ??
                                      getLessons(resolveCurriculumTopic(subject.id) ?? subject.id)
                                        .length}{' '}
                                    lessons
                                  </span>
                                </div>
                                <h3>{subject.title}</h3>
                                <p>{subject.description}</p>
                                <div className="subject-progress">
                                  <div>
                                    <span>
                                      {study?.started ? 'Lesson completion' : 'Not started'}
                                    </span>
                                    <strong>{study?.percentage ?? 0}%</strong>
                                  </div>
                                  <progress
                                    value={study?.percentage ?? 0}
                                    max={100}
                                    aria-label={`${subject.title} lesson completion`}
                                  />
                                </div>
                                <div className="subject-card-actions">
                                  <button
                                    type="button"
                                    className="primary-button subject-open"
                                    aria-label={`${lessonLabel}: ${subject.title}`}
                                    ref={
                                      selectedTopic?.id === subject.id ? learnButtonRef : undefined
                                    }
                                    onClick={() => launchLearning(subject)}
                                  >
                                    {lessonLabel}
                                    <ArrowRight size={15} aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    className="secondary-button subject-assess"
                                    aria-label={`${assessmentLabel}: ${subject.title}`}
                                    ref={
                                      selectedTopic?.id === subject.id ? startButtonRef : undefined
                                    }
                                    onClick={() => launchAssessment(subject)}
                                  >
                                    {assessmentLabel}
                                  </button>
                                </div>
                              </article>
                            )
                          })}
                      </div>
                    </section>
                  ))}
                  {visibleCount === 0 && (
                    <section className="student-empty">
                      <Search size={28} aria-hidden="true" />
                      <h2>No subjects match your search.</h2>
                      <p>Try another topic or clear your filters.</p>
                      <button
                        className="secondary-button"
                        onClick={() => {
                          setQuery('')
                          setDomainFilter('all')
                        }}
                      >
                        Clear filters
                      </button>
                    </section>
                  )}
                </section>
              )}
              {page === 'Assessment' && (
                <>
                  <div className="student-heading">
                    <h1>Assessment</h1>
                    <p>
                      Check your understanding, review mistakes and measure improvement through a
                      new attempt.
                    </p>
                  </div>
                  <div className="student-assessment-grid">
                    <section className="student-card student-assessment-panel">
                      <h2>Choose your subject</h2>
                      <label htmlFor="assessment-subject">Assessment subject</label>
                      <select
                        id="assessment-subject"
                        value={selectedTopic?.id ?? ''}
                        onChange={(event) =>
                          go({
                            page,
                            subject:
                              available.find((subject) => subject.id === event.target.value) ??
                              null,
                          })
                        }
                      >
                        <option value="">Select a subject</option>
                        {available.map((subject) => (
                          <option key={subject.id} value={subject.id}>
                            {subject.title}
                          </option>
                        ))}
                      </select>
                      {selectedTopic && (
                        <>
                          <h3>{selectedTopic.title}</h3>
                          {resumeDraft && resumeDraft.phase !== 'completed' ? (
                            <p>
                              {resumeDraft.phase === 'answering'
                                ? 'Your unfinished answers are saved. Resume without starting over.'
                                : 'Your submission is saved. Recover the existing attempt.'}
                            </p>
                          ) : (
                            <p>
                              Answer questions and rate your confidence. Your score measures
                              performance, not mastery.
                            </p>
                          )}
                          <div className="student-actions">
                            {canRetake && (
                              <button
                                className="primary-button"
                                onClick={() => launchAssessment(selectedTopic, true)}
                              >
                                Start new assessment <ArrowRight size={16} />
                              </button>
                            )}
                            <button
                              className={canRetake ? 'secondary-button' : 'primary-button'}
                              ref={startButtonRef}
                              onClick={() => launchAssessment(selectedTopic)}
                            >
                              {resumeDraft
                                ? resumeDraft.phase === 'answering'
                                  ? 'Resume assessment'
                                  : 'Recover saved assessment'
                                : 'Start assessment'}
                            </button>
                          </div>
                        </>
                      )}
                    </section>
                    <section className="student-card student-attempt-panel">
                      <h2>Past performance</h2>
                      {currentRecord ? (
                        <>
                          <span className="student-score">
                            {Math.round(currentRecord.attempt.result.score * 100)}%
                          </span>
                          <p>
                            {currentRecord.attempt.result.correct}/
                            {currentRecord.attempt.result.total_questions} correct on a completed
                            attempt.
                          </p>
                          <button
                            className="secondary-button"
                            onClick={() =>
                              openEvidence(
                                currentRecord.subject,
                                currentRecord.attempt.result.session_id,
                                'Concept explorer',
                              )
                            }
                          >
                            View assessment analysis
                          </button>
                        </>
                      ) : (
                        <p>Complete an assessment to see your first score.</p>
                      )}
                      <button
                        className="student-link"
                        onClick={() => navigate('Assessment history')}
                      >
                        Assessment history <ArrowRight size={15} />
                      </button>
                    </section>
                  </div>
                  <VerifiedProgress sessions={verifiedSessions} onResume={resumeVerifiedSession} />
                  {incomplete.length > 0 && (
                    <section className="student-card student-resume-panel">
                      <h2>Unfinished assessments</h2>
                      {incomplete.map(
                        ({ subject, draft }) =>
                          draft.status === 'ready' && (
                            <div className="student-list-row" key={subject.id}>
                              <div>
                                <strong>{subject.title}</strong>
                                <p>
                                  {draft.draft.phase === 'answering'
                                    ? `${Object.values(draft.draft.answers).filter((answer) => answer.selectedOption !== undefined && answer.confidence !== undefined).length} of ${draft.draft.assessment.total_questions} answered`
                                    : 'Awaiting result recovery'}
                                </p>
                              </div>
                              <button
                                className="secondary-button"
                                onClick={() => launchAssessment(subject)}
                              >
                                Continue
                              </button>
                            </div>
                          ),
                      )}
                    </section>
                  )}
                </>
              )}
              {page === 'My progress' && (
                <>
                  <div className="student-heading">
                    <h1>My progress</h1>
                    <p>Track completed lessons and assessment results separately.</p>
                  </div>
                  <VerifiedProgress sessions={verifiedSessions} onResume={resumeVerifiedSession} />
                  <section className="student-card student-progress-summary">
                    <div>
                      <h2>Curriculum progress</h2>
                      <p>
                        {finishedLessons} of {totalLessons} lessons completed across all subjects
                      </p>
                      <progress
                        aria-label="Overall lesson completion"
                        value={lessonPercent}
                        max={100}
                      />
                    </div>
                    <strong className="student-score">{lessonPercent}%</strong>
                  </section>
                  <section className="student-card student-table">
                    <h2>Subject progress</h2>
                    {[...progress]
                      .sort(
                        (a, b) =>
                          Number(Boolean(b.study?.started)) - Number(Boolean(a.study?.started)),
                      )
                      .map(({ subject, study, history }) => {
                        const attempts = history.status === 'ready' ? history.attempts : []
                        const last = attempts[attempts.length - 1]
                        const first = attempts[0]
                        const delta =
                          last && first && attempts.length > 1
                            ? Math.round((last.result.score - first.result.score) * 100)
                            : null
                        return (
                          <div className="student-progress-table-row" key={subject.id}>
                            <div>
                              <strong>{subject.title}</strong>
                              <p>
                                {study?.completed ?? 0}/{study?.total ?? 0} lessons
                              </p>
                            </div>
                            <div>
                              <progress
                                value={study?.percentage ?? 0}
                                max={100}
                                aria-label={`${subject.title} progress`}
                              />
                              <small>{study?.percentage ?? 0}% complete</small>
                            </div>
                            <div>
                              <strong>
                                {last ? `${Math.round(last.result.score * 100)}%` : 'Not assessed'}
                              </strong>
                              <p>
                                {delta === null
                                  ? `${attempts.length} attempts`
                                  : `${delta > 0 ? '+' : ''}${delta} percentage points`}
                              </p>
                            </div>
                            <button
                              className="secondary-button"
                              onClick={() => launchLearning(subject)}
                            >
                              {study?.started ? 'Resume' : 'Begin'} lessons
                            </button>
                          </div>
                        )
                      })}
                  </section>
                </>
              )}
              {page === 'Assessment history' && (
                <>
                  <div className="student-heading">
                    <h1>Assessment history</h1>
                    <p>Revisit a specific completed attempt and compare your scores over time.</p>
                  </div>
                  <section className="student-card student-table">
                    {!records.length && (
                      <div className="student-empty">
                        <History size={28} />
                        <h2>No completed assessments yet</h2>
                        <button className="primary-button" onClick={() => navigate('Assessment')}>
                          Open assessment
                        </button>
                      </div>
                    )}
                    {records.map(({ subject, attempt }) => (
                      <article
                        className="student-history-row"
                        key={`${subject.id}:${attempt.result.session_id}`}
                      >
                        <div>
                          <h2>{subject.title}</h2>
                          <p>
                            {new Date(attempt.completedAt).toLocaleString()} /{' '}
                            {attempt.result.correct} of {attempt.result.total_questions} correct
                          </p>
                        </div>
                        <strong className="student-history-score">
                          {Math.round(attempt.result.score * 100)}%
                        </strong>
                        <button
                          className="secondary-button"
                          onClick={() =>
                            openEvidence(subject, attempt.result.session_id, 'Concept explorer')
                          }
                        >
                          View this attempt <ArrowRight size={15} />
                        </button>
                      </article>
                    ))}
                  </section>
                  {progress.some(({ history }) => history.status !== 'ready') && (
                    <p role="alert" className="student-alert">
                      Some saved assessment records could not be read. No records have been deleted.
                    </p>
                  )}
                </>
              )}
              {(page === 'Concept explorer' ||
                page === 'Knowledge map' ||
                page === 'Mistake journal' ||
                page === 'Learning plan') && (
                <>
                  <div className="student-heading">
                    <h1>{page}</h1>
                    <p>
                      {page === 'Concept explorer'
                        ? 'See what you understood and what needs more practice.'
                        : page === 'Knowledge map'
                          ? 'See how topics connect and choose what to learn next.'
                          : page === 'Mistake journal'
                            ? 'Learn from your answers and understand the correct reasoning.'
                            : 'Focus on the concepts your assessment shows need attention.'}
                    </p>
                  </div>
                  {currentRecord && selectedTopic ? (
                    <>
                      <section className="student-evidence-header">
                        <div>
                          <strong>{selectedTopic.title}</strong>
                          <p>
                            Previous assessment:{' '}
                            {Math.round(currentRecord.attempt.result.score * 100)}% /{' '}
                            {currentRecord.attempt.result.correct} of{' '}
                            {currentRecord.attempt.result.total_questions} correct
                          </p>
                        </div>
                        <label>
                          Assessment attempt{' '}
                          <select
                            aria-label="Assessment attempt"
                            value={currentRecord.attempt.result.session_id}
                            onChange={(event) => {
                              setSelectedAttemptId(event.target.value)
                              setGraphSelection(null)
                            }}
                          >
                            {subjectRecords.map(({ attempt }) => (
                              <option
                                key={attempt.result.session_id}
                                value={attempt.result.session_id}
                              >
                                {new Date(attempt.completedAt).toLocaleString()} /{' '}
                                {Math.round(attempt.result.score * 100)}%
                              </option>
                            ))}
                          </select>
                        </label>
                      </section>
                      {page === 'Learning plan' ? (
                        <AdaptiveLearningPlan
                          key={currentRecord.attempt.result.session_id}
                          sessionId={currentRecord.attempt.result.session_id}
                          topicId={currentRecord.canonical}
                          onStudy={(id) => launchLearning(selectedTopic, id)}
                          onAssessment={() => navigate('Assessment history')}
                          onMistakes={() => navigate('Mistake journal')}
                        />
                      ) : (
                        <IntelligenceErrorBoundary onReturn={() => navigate('Assessment history')}>
                          <Suspense
                            fallback={
                              <WorkspaceLoading onExit={() => navigate('Assessment history')} />
                            }
                          >
                            <LazyIntelligenceWorkspace
                              key={`${page}:${currentRecord.attempt.result.session_id}`}
                              sessionId={currentRecord.attempt.result.session_id}
                              topicId={currentRecord.canonical}
                              topicTitle={selectedTopic.title}
                              motionEnabled={motionEnabled}
                              dedicatedView={view}
                              questions={currentRecord.attempt.draft.assessment.questions}
                              initialSelectedId={graphSelection}
                              onViewChange={changeIntelligenceView}
                              onStudyConcept={(id) => launchLearning(selectedTopic, id)}
                              onExit={() => navigate('Assessment history')}
                            />
                          </Suspense>
                        </IntelligenceErrorBoundary>
                      )}
                    </>
                  ) : (
                    <section className="student-empty">
                      <Target size={30} />
                      <h2>{selectedTopic ? 'Complete an assessment first' : 'Choose a subject'}</h2>
                      <p>
                        {selectedTopic
                          ? `Complete the diagnostic for ${selectedTopic.title} to unlock your personal results and learning plan.`
                          : 'Choose a subject and take a diagnostic to see your knowledge map, mistakes and recommended next steps.'}
                      </p>
                      <button className="primary-button" onClick={() => navigate('Assessment')}>
                        Go to assessment
                      </button>
                      {latestRecord && (
                        <button
                          className="secondary-button"
                          onClick={() =>
                            openEvidence(
                              latestRecord.subject,
                              latestRecord.attempt.result.session_id,
                              page,
                            )
                          }
                        >
                          Open latest completed attempt
                        </button>
                      )}
                    </section>
                  )}
                </>
              )}
              {page === 'My notebook' && (
                <>
                  <div className="student-heading">
                    <h1>My notebook</h1>
                    <p>Your saved lesson notes, organised by subject.</p>
                  </div>
                  <div className="student-note-list">
                    {progress.flatMap(({ subject, canonical }) => {
                      const lessons = getLessons(canonical)
                      const state = loadStudyState(
                        canonical,
                        lessons.map((lesson) => lesson.concept_id),
                      )
                      return lessons
                        .filter((lesson) => state.notes[lesson.concept_id]?.trim())
                        .map((lesson) => (
                          <article className="student-card" key={lesson.concept_id}>
                            <div className="student-section-title">
                              <div>
                                <small>{subject.title}</small>
                                <h2>{lesson.title}</h2>
                              </div>
                              <button
                                className="secondary-button"
                                onClick={() => launchLearning(subject, lesson.concept_id)}
                              >
                                Open lesson
                              </button>
                            </div>
                            <p className="student-note">{state.notes[lesson.concept_id]}</p>
                          </article>
                        ))
                    })}
                  </div>
                  {!progress.some(({ canonical }) =>
                    Object.values(
                      loadStudyState(
                        canonical,
                        getLessons(canonical).map((lesson) => lesson.concept_id),
                      ).notes,
                    ).some((note) => note.trim()),
                  ) && (
                    <section className="student-empty">
                      <NotebookPen size={28} />
                      <h2>No notes yet</h2>
                      <p>Write a note inside any guided lesson to find it here later.</p>
                      <button className="primary-button" onClick={() => navigate('My subjects')}>
                        Browse subjects
                      </button>
                    </section>
                  )}
                </>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  )
}

export default App
