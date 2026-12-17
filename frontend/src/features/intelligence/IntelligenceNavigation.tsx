import { LayoutDashboard, ClipboardCheck, Network, ChevronRight } from 'lucide-react'

export type IntelligenceView = 'overview' | 'answers' | 'graph'

interface Props {
  value: IntelligenceView
  onChange: (value: IntelligenceView) => void
}

const views = [
  {
    id: 'overview',
    label: 'Overview',
    description: 'Understand your results',
    icon: LayoutDashboard,
  },
  {
    id: 'answers',
    label: 'Answer review',
    description: 'Learn from your responses',
    icon: ClipboardCheck,
  },
  {
    id: 'graph',
    label: 'Knowledge map',
    description: 'Explore concept connections',
    icon: Network,
  },
] as const

export function IntelligenceNavigation({ value, onChange }: Props) {
  return (
    <nav className="intelligence-sidebar" aria-label="Intelligence views">
      <div className="intelligence-sidebar-heading">Learning intelligence</div>

      {views.map(({ id, label, description, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-current={value === id ? 'page' : undefined}
          onClick={() => onChange(id)}
        >
          <Icon size={19} aria-hidden="true" />

          <span className="intelligence-sidebar-copy">
            <strong>{label}</strong>
            <small>{description}</small>
          </span>

          <ChevronRight className="intelligence-sidebar-arrow" size={15} aria-hidden="true" />
        </button>
      ))}

      <div className="intelligence-sidebar-note">
        Understand your results, then focus on what matters next.
      </div>
    </nav>
  )
}
