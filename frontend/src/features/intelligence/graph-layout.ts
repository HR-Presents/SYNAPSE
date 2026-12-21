import type { ValidatedKnowledgeGraph } from '../../schemas/intelligence'

export type GraphLayout = 'hierarchical' | 'radial' | 'force'

export type Point = {
  x: number
  y: number
}

export type GraphPositions = Record<string, Point>

export const NODE_WIDTH = 224
export const NODE_HEIGHT = 120

const HORIZONTAL_GAP = 76
const VERTICAL_GAP = 88

function orderedIds(graph: ValidatedKnowledgeGraph) {
  return graph.nodes.map((node) => node.id).sort((a, b) => a.localeCompare(b))
}

export function getPrerequisites(
  graph: ValidatedKnowledgeGraph,
  conceptId: string,
  recursive = true,
): Set<string> {
  const result = new Set<string>()

  function visit(id: string) {
    for (const edge of graph.edges) {
      if (edge.target === id && edge.source !== conceptId && !result.has(edge.source)) {
        result.add(edge.source)

        if (recursive) visit(edge.source)
      }
    }
  }

  visit(conceptId)

  return result
}

export function getDependents(
  graph: ValidatedKnowledgeGraph,
  conceptId: string,
  recursive = true,
): Set<string> {
  const result = new Set<string>()

  function visit(id: string) {
    for (const edge of graph.edges) {
      if (edge.source === id && edge.target !== conceptId && !result.has(edge.target)) {
        result.add(edge.target)

        if (recursive) visit(edge.target)
      }
    }
  }

  visit(conceptId)

  return result
}

export function getGraphDepths(graph: ValidatedKnowledgeGraph): Map<string, number> {
  const depths = new Map<string, number>()
  const visiting = new Set<string>()

  function depth(id: string): number {
    const cached = depths.get(id)

    if (cached !== undefined) return cached

    if (visiting.has(id)) {
      throw new Error('Circular prerequisite graph.')
    }

    visiting.add(id)

    const parents = [...getPrerequisites(graph, id, false)]

    const value = parents.length === 0 ? 0 : Math.max(...parents.map(depth)) + 1

    visiting.delete(id)
    depths.set(id, value)

    return value
  }

  for (const id of orderedIds(graph)) {
    depth(id)
  }

  return depths
}

function hierarchical(graph: ValidatedKnowledgeGraph): GraphPositions {
  const depths = getGraphDepths(graph)
  const levels = new Map<number, string[]>()
  const positions: GraphPositions = Object.create(null)

  for (const id of orderedIds(graph)) {
    const level = depths.get(id)!

    const group = levels.get(level) ?? []

    group.push(id)
    levels.set(level, group)
  }

  for (const [level, ids] of levels) {
    const spacing = NODE_WIDTH + HORIZONTAL_GAP

    ids.forEach((id, index) => {
      positions[id] = {
        x: (index - (ids.length - 1) / 2) * spacing,
        y: level * (NODE_HEIGHT + VERTICAL_GAP),
      }
    })
  }

  return positions
}

function radial(graph: ValidatedKnowledgeGraph): GraphPositions {
  const positions: GraphPositions = Object.create(null)
  const depths = getGraphDepths(graph)

  const ids = orderedIds(graph).sort(
    (a, b) => depths.get(a)! - depths.get(b)! || a.localeCompare(b),
  )

  if (ids.length === 0) return positions

  if (ids.length === 1) {
    positions[ids[0]!] = { x: 0, y: 0 }

    return positions
  }

  const root = ids[0]!
  const others = ids.slice(1)

  const diameter = Math.hypot(NODE_WIDTH + 40, NODE_HEIGHT + 40)

  const radius = Math.max(
    diameter,
    others.length > 1 ? diameter / (2 * Math.sin(Math.PI / others.length)) : diameter,
  )

  positions[root] = { x: 0, y: 0 }

  others.forEach((id, index) => {
    const angle = (index / others.length) * Math.PI * 2 - Math.PI / 2

    positions[id] = {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
    }
  })

  return positions
}

function separate(positions: GraphPositions, ids: string[]) {
  const minX = NODE_WIDTH + 36
  const minY = NODE_HEIGHT + 36

  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = positions[ids[i]!]!
      const b = positions[ids[j]!]!

      const dx = b.x - a.x
      const dy = b.y - a.y

      const overlapX = minX - Math.abs(dx)
      const overlapY = minY - Math.abs(dy)

      if (overlapX <= 0 || overlapY <= 0) {
        continue
      }

      if (overlapX < overlapY) {
        const shift = (overlapX / 2 + 0.1) * (dx >= 0 ? 1 : -1)

        a.x -= shift
        b.x += shift
      } else {
        const shift = (overlapY / 2 + 0.1) * (dy >= 0 ? 1 : -1)

        a.y -= shift
        b.y += shift
      }
    }
  }
}

function hasOverlap(positions: GraphPositions, ids: string[]) {
  return ids.some((id, i) =>
    ids.slice(i + 1).some((other) => {
      const a = positions[id]!
      const b = positions[other]!

      return Math.abs(a.x - b.x) < NODE_WIDTH + 24 && Math.abs(a.y - b.y) < NODE_HEIGHT + 24
    }),
  )
}

function force(graph: ValidatedKnowledgeGraph): GraphPositions {
  const positions = radial(graph)
  const ids = orderedIds(graph)

  if (ids.length < 2) return positions

  const edges = [...graph.edges].sort((a, b) =>
    JSON.stringify([a.source, a.target]).localeCompare(JSON.stringify([b.source, b.target])),
  )

  for (let iteration = 0; iteration < 180; iteration++) {
    const temperature = 1 - iteration / 180

    const forces = new Map(ids.map((id) => [id, { x: 0, y: 0 }]))

    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const aId = ids[i]!
        const bId = ids[j]!

        const a = positions[aId]!
        const b = positions[bId]!

        const dx = b.x - a.x || 0.001
        const dy = b.y - a.y

        const distance = Math.max(Math.hypot(dx, dy), 1)

        const repulsion = 180000 / (distance * distance)

        const fx = (dx / distance) * repulsion
        const fy = (dy / distance) * repulsion

        forces.get(aId)!.x -= fx
        forces.get(aId)!.y -= fy
        forces.get(bId)!.x += fx
        forces.get(bId)!.y += fy
      }
    }

    for (const edge of edges) {
      const a = positions[edge.source]!
      const b = positions[edge.target]!

      const dx = b.x - a.x
      const dy = b.y - a.y

      const distance = Math.max(Math.hypot(dx, dy), 1)

      const attraction = (distance - 330) * 0.018

      const fx = (dx / distance) * attraction
      const fy = (dy / distance) * attraction

      forces.get(edge.source)!.x += fx
      forces.get(edge.source)!.y += fy
      forces.get(edge.target)!.x -= fx
      forces.get(edge.target)!.y -= fy
    }

    for (const id of ids) {
      const point = positions[id]!
      const movement = forces.get(id)!

      const fx = movement.x - point.x * 0.002
      const fy = movement.y - point.y * 0.002

      point.x += Math.max(-24, Math.min(24, fx)) * temperature

      point.y += Math.max(-24, Math.min(24, fy)) * temperature
    }

    separate(positions, ids)
  }

  for (let pass = 0; pass < 80; pass++) {
    separate(positions, ids)
  }

  if (hasOverlap(positions, ids)) {
    return radial(graph)
  }

  return positions
}

export function calculateGraphLayout(
  graph: ValidatedKnowledgeGraph,
  layout: GraphLayout,
): GraphPositions {
  switch (layout) {
    case 'hierarchical':
      return hierarchical(graph)

    case 'radial':
      return radial(graph)

    case 'force':
      return force(graph)
  }
}
