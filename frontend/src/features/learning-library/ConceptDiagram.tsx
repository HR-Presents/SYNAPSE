import { ScientificVisual } from './ScientificVisual'
import { ArrowDown, Network } from 'lucide-react'
import { conceptDiagrams } from './concept-diagrams'
import { MathematicalVisual } from './MathematicalVisual'
import './concept-diagram.css'

export function ConceptDiagram({ conceptId }: { conceptId: string }) {
  const diagram = Object.hasOwn(conceptDiagrams, conceptId) ? conceptDiagrams[conceptId] : undefined

  if (!diagram) return null

  const branching = conceptId === 'linux.filesystem' || conceptId === 'net.subnet'

  return (
    <figure className="concept-diagram" aria-label={diagram.title}>
      <div className="concept-diagram-heading">
        <Network size={20} aria-hidden="true" />
        <span>VISUAL UNDERSTANDING</span>
      </div>

      <h3>{diagram.title}</h3>

      <MathematicalVisual conceptId={conceptId} />
      <ScientificVisual conceptId={conceptId} />

      {branching ? (
        <div className="diagram-branch">
          <div className="diagram-node">{diagram.nodes[0]}</div>

          <ArrowDown className="diagram-arrow" size={22} aria-hidden="true" />

          <div className="diagram-children">
            {diagram.nodes.slice(1).map((node) => (
              <div className="diagram-node" key={node}>
                {node}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className={`diagram-nodes diagram-${diagram.layout}`}>
          {diagram.nodes.map((node, index) => (
            <div className="diagram-step" key={node}>
              <div className={`diagram-node diagram-tone-${index % 4}`}>
                {diagram.layout === 'flow' && (
                  <span className="diagram-number">{String(index + 1).padStart(2, '0')}</span>
                )}

                <strong>{node}</strong>
              </div>

              {diagram.layout !== 'comparison' && index < diagram.nodes.length - 1 && (
                <ArrowDown className="diagram-arrow" size={22} aria-hidden="true" />
              )}
            </div>
          ))}
        </div>
      )}

      <figcaption>
        <strong>Understand the relationship</strong>
        <p>{diagram.explanation}</p>
      </figcaption>
    </figure>
  )
}
