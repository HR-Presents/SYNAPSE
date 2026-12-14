const nodes = Array.from({ length: 12 }, (_, index) => {
  const angle = (index * Math.PI * 2) / 12
  const radius = index % 2 === 0 ? 120 : 88

  return {
    x: 180 + Math.cos(angle) * radius,
    y: 180 + Math.sin(angle) * radius,
  }
})

export function KnowledgeCore() {
  return (
    <div className="knowledge-core" aria-hidden="true">
      <svg viewBox="0 0 360 360">
        <defs>
          <radialGradient id="core-glow">
            <stop offset="0%" stopColor="#5eead4" stopOpacity=".18" />
            <stop offset="100%" stopColor="#5eead4" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="180" cy="180" r="175" fill="url(#core-glow)" />

        {[48, 80, 112, 145].map((radius) => (
          <circle
            key={radius}
            cx="180"
            cy="180"
            r={radius}
            fill="none"
            stroke="#5eead4"
            strokeOpacity=".12"
          />
        ))}

        <g className="core-orbit">
          {nodes.map((node, index) => {
            const next = nodes[(index + 4) % nodes.length]!

            return (
              <g key={index}>
                <line
                  x1="180"
                  y1="180"
                  x2={node.x}
                  y2={node.y}
                  stroke="#5eead4"
                  strokeOpacity=".22"
                />
                <line
                  x1={node.x}
                  y1={node.y}
                  x2={next.x}
                  y2={next.y}
                  stroke="#5eead4"
                  strokeOpacity=".35"
                />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="10"
                  fill="#102c2b"
                  stroke="#5eead4"
                  strokeOpacity=".6"
                />
                <circle cx={node.x} cy={node.y} r="3" fill="#5eead4" />
              </g>
            )
          })}
        </g>

        <circle className="core-pulse" cx="180" cy="180" r="30" fill="none" stroke="#5eead4" />
        <circle cx="180" cy="180" r="24" fill="#102c2b" stroke="#5eead4" />
        <circle cx="180" cy="180" r="8" fill="#5eead4" />
      </svg>
    </div>
  )
}
