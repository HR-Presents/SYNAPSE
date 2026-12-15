import { useState } from 'react'
import { Search, Lock, ArrowRight, CheckCircle2 } from 'lucide-react'
import { domains, subjects, searchDomains, type Subject } from './catalog'
import './subject-library.css'

type Props = {
  selectedId?: string
  onSelect: (subject: Subject) => void
}

export function SubjectLibrary({ selectedId, onSelect }: Props) {
  const [query, setQuery] = useState('')
  const [domainId, setDomainId] = useState('all')

  const visibleDomains = searchDomains(query, domainId)
  const available = subjects.filter((subject) => subject.status === 'available').length

  return (
    <div className="subject-library">
      <div className="library-metrics">
        <div>
          <strong>{domains.length}</strong>
          <span>Learning domains</span>
        </div>
        <div>
          <strong>{subjects.length}</strong>
          <span>Catalogued subjects</span>
        </div>
        <div>
          <strong>{available}</strong>
          <span>Available now</span>
        </div>
      </div>

      <div className="library-controls">
        <label className="library-search">
          <Search size={19} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search subjects"
            placeholder="Search subjects or concepts..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <label className="library-filter">
          <span>Domain</span>
          <select value={domainId} onChange={(event) => setDomainId(event.target.value)}>
            <option value="all">All domains</option>
            {domains.map((domain) => (
              <option key={domain.id} value={domain.id}>
                {domain.title}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="library-results" aria-live="polite">
        {visibleDomains.reduce((total, domain) => total + domain.subjects.length, 0)} subjects found
      </p>

      <div className="library-grid">
        {visibleDomains.map((domain) => {
          const DomainIcon = domain.icon

          return (
            <section
              className={`library-domain library-${domain.color}`}
              key={domain.id}
              aria-labelledby={`domain-${domain.id}`}
            >
              <div className="library-domain-header">
                <div className="library-domain-icon">
                  <DomainIcon size={28} aria-hidden="true" />
                </div>
                <div>
                  <h3 id={`domain-${domain.id}`}>{domain.title}</h3>
                  <span>{domain.subjects.length} subjects</span>
                </div>
              </div>

              <div className="library-subjects">
                {domain.subjects.map((subject) => (
                  <button
                    key={subject.id}
                    type="button"
                    className="library-subject"
                    disabled={subject.status !== 'available'}
                    aria-pressed={selectedId === subject.id}
                    onClick={() => onSelect(subject)}
                  >
                    <span className="library-subject-copy">
                      <strong>{subject.title}</strong>
                      <span>{subject.description}</span>
                      {subject.status === 'planned' && <small>Curriculum pending</small>}
                    </span>

                    {subject.status === 'planned' ? (
                      <Lock size={17} aria-hidden="true" />
                    ) : selectedId === subject.id ? (
                      <CheckCircle2 size={20} aria-hidden="true" />
                    ) : (
                      <ArrowRight size={20} aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>
            </section>
          )
        })}
      </div>

      {visibleDomains.length === 0 && (
        <div className="library-empty">
          <h3>No matching subjects</h3>
          <p>Try another search or select a different domain.</p>
          <button
            type="button"
            className="secondary-button"
            onClick={() => {
              setQuery('')
              setDomainId('all')
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  )
}
