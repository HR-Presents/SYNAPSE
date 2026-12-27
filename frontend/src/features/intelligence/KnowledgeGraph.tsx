import { useMemo, useState } from 'react'
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useReactFlow,
} from '@xyflow/react'
import type { Edge, Node, NodeProps } from '@xyflow/react'
import { Focus, Network, RotateCcw } from 'lucide-react'
import type { ValidatedKnowledgeGraph } from '../../schemas/intelligence'
import { calculateGraphLayout, getPrerequisites, NODE_WIDTH, NODE_HEIGHT } from './graph-layout'
import type { GraphLayout } from './graph-layout'
import '@xyflow/react/dist/style.css'
import './KnowledgeGraph.css'

type Concept = ValidatedKnowledgeGraph['nodes'][number]
type Status = Concept['status']
type StatusFilter = Status | 'all'

type ConceptData = {
  concept: Concept
  active: boolean
  dimmed: boolean
}

type ConceptFlowNode = Node<ConceptData, 'concept'>

const statusLabels: Record<Status, string> = {
  unknown: 'Not assessed',
  gap: 'Knowledge gap',
  learning: 'Learning',
  mastered: 'Mastered',
}

const statusColors: Record<Status, string> = {
  unknown: '#9293a6',
  gap: '#d18c83',
  learning: '#bba0ec',
  mastered: '#86c6a3',
}

const layouts: { value: GraphLayout; label: string }[] = [
  { value: 'hierarchical', label: 'Hierarchy' },
  { value: 'radial', label: 'Constellation' },
  { value: 'force', label: 'Force-directed' },
]

function ConceptNode({ data }: NodeProps<ConceptFlowNode>) {
  const { concept, active, dimmed } = data
  const percentage = Math.round(concept.mastery * 100)

  return (
    <div
      className={[
        'synapse-concept-node',
        `concept-status-${concept.status}`,
        active ? 'concept-active' : '',
        dimmed ? 'concept-dimmed' : '',
      ].join(' ')}
      aria-label={`${concept.label}: ${statusLabels[concept.status]}`}
    >
      <Handle type="target" position={Position.Top} isConnectable={false} />

      <div className="concept-node-top">
        <span className="concept-status">
          <span
            className="concept-status-dot"
            style={{
              background: statusColors[concept.status],
            }}
          />
          {statusLabels[concept.status]}
        </span>

        <span className="concept-score">
          {concept.status === 'unknown' ? '—' : `${percentage}%`}
        </span>
      </div>

      <strong className="concept-node-label">{concept.label}</strong>

      <div className="concept-node-track">
        <span
          style={{
            width: `${percentage}%`,
            background: statusColors[concept.status],
          }}
        />
      </div>

      <Handle type="source" position={Position.Bottom} isConnectable={false} />
    </div>
  )
}

const nodeTypes = {
  concept: ConceptNode,
}

function createNodes(graph: ValidatedKnowledgeGraph, layout: GraphLayout): ConceptFlowNode[] {
  const positions = calculateGraphLayout(graph, layout)

  return graph.nodes.map((concept) => ({
    id: concept.id,
    type: 'concept',
    position: positions[concept.id]!,
    width: NODE_WIDTH,
    height: NODE_HEIGHT,
    draggable: true,
    selectable: true,
    connectable: false,
    ariaLabel: concept.label,
    data: {
      concept,
      active: false,
      dimmed: false,
    },
  }))
}

type KnowledgeGraphProps = {
  graph: ValidatedKnowledgeGraph
  selectedId: string | null
  onSelect: (conceptId: string | null) => void
  motionEnabled?: boolean
}

function GraphCanvas({ graph, selectedId, onSelect, motionEnabled = true }: KnowledgeGraphProps) {
  const [layout, setLayout] = useState<GraphLayout>('hierarchical')

  const [filter, setFilter] = useState<StatusFilter>('all')

  const [focusMode, setFocusMode] = useState(false)

  const [nodes, setNodes, onNodesChange] = useNodesState<ConceptFlowNode>(
    createNodes(graph, 'hierarchical'),
  )

  const { fitView } = useReactFlow<ConceptFlowNode>()

  const prerequisites = useMemo(
    () => (selectedId ? getPrerequisites(graph, selectedId) : new Set<string>()),
    [graph, selectedId],
  )

  const displayedNodes = useMemo(
    () =>
      nodes.map((node) => {
        const active = node.id === selectedId

        const statusMismatch = filter !== 'all' && node.data.concept.status !== filter

        const focusMismatch =
          focusMode && selectedId !== null && !active && !prerequisites.has(node.id)

        return {
          ...node,
          selected: active,
          data: {
            ...node.data,
            active,
            dimmed: statusMismatch || focusMismatch,
          },
        }
      }),
    [nodes, selectedId, filter, focusMode, prerequisites],
  )

  const edges = useMemo<Edge[]>(
    () =>
      graph.edges.map((edge) => {
        const highlighted =
          selectedId !== null &&
          prerequisites.has(edge.source) &&
          (edge.target === selectedId || prerequisites.has(edge.target))

        const color = highlighted ? '#d2b8ff' : '#655879'

        return {
          id: JSON.stringify([edge.source, edge.target]),
          source: edge.source,
          target: edge.target,
          type: 'smoothstep',
          selectable: false,
          animated: motionEnabled && highlighted,
          style: {
            stroke: color,
            strokeWidth: highlighted ? 2.4 : 1.4,
            opacity: focusMode && selectedId && !highlighted ? 0.15 : 0.9,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color,
            width: 16,
            height: 16,
          },
        }
      }),
    [graph, selectedId, prerequisites, focusMode, motionEnabled],
  )

  function changeLayout(next: GraphLayout) {
    setLayout(next)
    setNodes(createNodes(graph, next))

    requestAnimationFrame(() => {
      void fitView({
        padding: 0.18,
        duration: motionEnabled ? 350 : 0,
      })
    })
  }

  return (
    <section className="synapse-knowledge-graph" aria-label="Interactive knowledge graph">
      <header className="knowledge-graph-header">
        <div>
          <p className="graph-eyebrow">
            <Network size={14} aria-hidden="true" />
            VISUAL INTELLIGENCE
          </p>

          <h2>Explore your understanding.</h2>

          <p className="graph-description">
            Discover how concepts connect and which foundations need reinforcement.
          </p>
        </div>

        <div className="graph-counts">
          <strong>{graph.nodes.length}</strong>
          <span>Concepts</span>
          <strong>{graph.edges.length}</strong>
          <span>Connections</span>
        </div>
      </header>

      <div className="graph-toolbar">
        <div className="graph-layout-switch" role="group" aria-label="Graph layout">
          {layouts.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={layout === option.value}
              onClick={() => changeLayout(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="graph-toolbar-actions">
          <label className="graph-filter">
            <span>Status</span>
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value as StatusFilter)}
            >
              <option value="all">All concepts</option>
              <option value="gap">Knowledge gaps</option>
              <option value="learning">Learning</option>
              <option value="mastered">Mastered</option>
              <option value="unknown">Not assessed</option>
            </select>
          </label>

          <button
            type="button"
            aria-pressed={focusMode}
            onClick={() => setFocusMode((previous) => !previous)}
          >
            <Focus size={16} aria-hidden="true" />
            Focus
          </button>

          <button
            type="button"
            onClick={() => changeLayout(layout)}
            aria-label="Reset graph positions"
          >
            <RotateCcw size={16} aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      <div className="knowledge-graph-canvas">
        <ReactFlow<ConceptFlowNode, Edge>
          nodes={displayedNodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onNodeClick={(_, node) => onSelect(node.id)}
          onSelectionChange={({ nodes: selected }) => {
            if (selected.length === 1) {
              onSelect(selected[0]!.id)
            }
          }}
          onPaneClick={() => onSelect(null)}
          nodesConnectable={false}
          edgesFocusable={false}
          deleteKeyCode={null}
          multiSelectionKeyCode={null}
          minZoom={0.15}
          maxZoom={2}
          fitView
          fitViewOptions={{ padding: 0.18 }}
          className="dark"
        >
          <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="#393143" />

          <Controls showInteractive={false} position="bottom-left" />

          <MiniMap
            pannable
            zoomable
            position="bottom-right"
            nodeColor={(node) => {
              const concept = graph.nodes.find((item) => item.id === node.id)

              return statusColors[concept?.status ?? 'unknown']
            }}
            maskColor="rgba(12, 10, 18, 0.7)"
          />
        </ReactFlow>
      </div>

      <div className="graph-concept-selector">
        <label>
          Inspect concept
          <select
            value={selectedId ?? ''}
            onChange={(event) => onSelect(event.target.value || null)}
          >
            <option value="">Choose a concept</option>

            {graph.nodes.map((node) => (
              <option key={node.id} value={node.id}>
                {node.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <details className="graph-text-alternative">
        <summary>Read concept relationships as a list</summary>
        <ul>
          {graph.nodes.map((node) => {
            const prerequisites = graph.edges
              .filter((edge) => edge.target === node.id)
              .map((edge) => graph.nodes.find((item) => item.id === edge.source)?.label)
              .filter((label): label is string => Boolean(label))
            return (
              <li key={node.id}>
                <strong>{node.label}</strong>
                <span>
                  {statusLabels[node.status]}
                  {node.status !== 'unknown' && ` / ${Math.round(node.mastery * 100)}% mastery`}
                </span>
                <span>
                  Prerequisites: {prerequisites.length ? prerequisites.join(', ') : 'None'}
                </span>
              </li>
            )
          })}
        </ul>
      </details>

      <footer className="graph-footer">
        <div className="graph-legend">
          {(Object.keys(statusLabels) as Status[]).map((status) => (
            <span key={status}>
              <i
                style={{
                  background: statusColors[status],
                }}
              />
              {statusLabels[status]}
            </span>
          ))}
        </div>

        <p>
          Arrows point from prerequisites to dependent concepts. Mastery status is supplied by the
          backend.
        </p>
      </footer>
    </section>
  )
}

export function KnowledgeGraph(props: KnowledgeGraphProps) {
  if (props.graph.nodes.length === 0) {
    return (
      <section className="synapse-knowledge-graph" aria-label="Interactive knowledge graph">
        <p role="status">No concept relationships are available yet.</p>
      </section>
    )
  }

  const graphKey = JSON.stringify(props.graph)

  return (
    <ReactFlowProvider key={graphKey}>
      <GraphCanvas {...props} />
    </ReactFlowProvider>
  )
}
