export type IntelligenceView = 'overview' | 'answers' | 'graph'

interface Props {
  value: IntelligenceView
  onChange: (value: IntelligenceView) => void
}

const views = [
  ['overview', '01', 'Overview'],
  ['answers', '02', 'Answer review'],
  ['graph', '03', 'Knowledge map'],
] as const

export function IntelligenceNavigation({ value, onChange }: Props) {
  return (
    <nav className="intelligence-navigation" aria-label="Intelligence views">
      {views.map(([id, number, label]) => (
        <button
          key={id}
          type="button"
          aria-current={value === id ? 'page' : undefined}
          onClick={() => onChange(id)}
        >
          <span>{number}</span>
          <strong>{label}</strong>
        </button>
      ))}
    </nav>
  )
}
