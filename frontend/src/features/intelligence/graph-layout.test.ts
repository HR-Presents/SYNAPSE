import { describe, expect, it } from 'vitest'
import { ValidatedKnowledgeGraphSchema } from '../../schemas/intelligence'
import {
  calculateGraphLayout,
  getDependents,
  getGraphDepths,
  getPrerequisites,
  NODE_HEIGHT,
  NODE_WIDTH,
} from './graph-layout'
import type { GraphLayout } from './graph-layout'

const ids = [
  'os',
  'filesystem',
  'shell',
  'users',
  'commands',
  'permissions',
  'processes',
  'administration',
]

const relationships = [
  ['os', 'filesystem'],
  ['os', 'shell'],
  ['os', 'users'],
  ['filesystem', 'commands'],
  ['shell', 'commands'],
  ['filesystem', 'permissions'],
  ['users', 'permissions'],
  ['commands', 'processes'],
  ['permissions', 'administration'],
  ['processes', 'administration'],
]

const graph = ValidatedKnowledgeGraphSchema.parse({
  nodes: ids.map((id) => ({
    id,
    label: id,
    mastery: 0.5,
    status: 'learning',
  })),
  edges: relationships.map(([source, target]) => ({
    source,
    target,
    relation: 'prerequisite',
  })),
})

const layouts: GraphLayout[] = ['hierarchical', 'radial', 'force']

describe('Graph relationships', () => {
  it('finds direct prerequisites', () => {
    expect(getPrerequisites(graph, 'commands', false)).toEqual(new Set(['filesystem', 'shell']))
  })

  it('finds recursive prerequisites', () => {
    expect(getPrerequisites(graph, 'commands')).toEqual(new Set(['filesystem', 'shell', 'os']))
  })

  it('finds all administration prerequisites', () => {
    expect(getPrerequisites(graph, 'administration').size).toBe(7)
  })

  it('finds direct dependents', () => {
    expect(getDependents(graph, 'os', false)).toEqual(new Set(['filesystem', 'shell', 'users']))
  })

  it('finds recursive dependents', () => {
    expect(getDependents(graph, 'os').size).toBe(7)
  })

  it('handles foundational concepts', () => {
    expect(getPrerequisites(graph, 'os').size).toBe(0)
  })

  it('handles terminal concepts', () => {
    expect(getDependents(graph, 'administration').size).toBe(0)
  })

  it('handles unknown concepts', () => {
    expect(getPrerequisites(graph, 'missing').size).toBe(0)
    expect(getDependents(graph, 'missing').size).toBe(0)
  })

  it('calculates longest prerequisite depth', () => {
    const depths = getGraphDepths(graph)

    expect(depths.get('os')).toBe(0)
    expect(depths.get('commands')).toBe(2)
    expect(depths.get('processes')).toBe(3)
    expect(depths.get('administration')).toBe(4)
  })
})

describe.each(layouts)('%s graph layout', (layout) => {
  it('positions every concept', () => {
    const positions = calculateGraphLayout(graph, layout)

    expect(Object.keys(positions).sort()).toEqual([...ids].sort())
  })

  it('produces finite coordinates', () => {
    const positions = calculateGraphLayout(graph, layout)

    for (const point of Object.values(positions)) {
      expect(Number.isFinite(point.x)).toBe(true)
      expect(Number.isFinite(point.y)).toBe(true)
    }
  })

  it('produces deterministic positions', () => {
    expect(calculateGraphLayout(graph, layout)).toEqual(calculateGraphLayout(graph, layout))
  })

  it('avoids overlapping concept cards', () => {
    const positions = Object.values(calculateGraphLayout(graph, layout))

    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const a = positions[i]!
        const b = positions[j]!

        expect(Math.abs(a.x - b.x) >= NODE_WIDTH || Math.abs(a.y - b.y) >= NODE_HEIGHT).toBe(true)
      }
    }
  })

  it('handles empty graphs', () => {
    expect(calculateGraphLayout({ nodes: [], edges: [] }, layout)).toEqual({})
  })

  it('handles single concepts', () => {
    const positions = calculateGraphLayout({ nodes: [graph.nodes[0]!], edges: [] }, layout)

    expect(Object.keys(positions)).toHaveLength(1)
  })

  it('handles disconnected concepts', () => {
    const positions = calculateGraphLayout({ nodes: graph.nodes, edges: [] }, layout)

    expect(Object.keys(positions)).toHaveLength(8)
  })

  it('does not mutate backend data', () => {
    const before = JSON.stringify(graph)

    calculateGraphLayout(graph, layout)

    expect(JSON.stringify(graph)).toBe(before)
  })

  it('is independent of input ordering', () => {
    const reordered = {
      nodes: [...graph.nodes].reverse(),
      edges: [...graph.edges].reverse(),
    }

    expect(calculateGraphLayout(reordered, layout)).toEqual(calculateGraphLayout(graph, layout))
  })
})

describe('Hierarchical direction', () => {
  it('positions prerequisites above dependents', () => {
    const positions = calculateGraphLayout(graph, 'hierarchical')

    for (const edge of graph.edges) {
      expect(positions[edge.source]!.y).toBeLessThan(positions[edge.target]!.y)
    }
  })
})
