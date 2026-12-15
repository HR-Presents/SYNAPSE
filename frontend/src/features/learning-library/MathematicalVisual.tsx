import type { ReactNode } from 'react'

import { mathematicalVisualIds } from './mathematical-visual-ids'

const purple = '#79649d'
const green = '#64846c'
const ink = '#302b38'

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg className="mathematical-visual" viewBox="0 0 320 200" role="img" aria-label={label}>
      <title>{label}</title>
      {children}
    </svg>
  )
}

function Label({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <text x={x} y={y} textAnchor="middle" fill={ink} fontSize="12">
      {children}
    </text>
  )
}

function Axes() {
  return (
    <g>
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i}>
          <line x1={40 + i * 30} y1="10" x2={40 + i * 30} y2="190" stroke="#e4dfe8" />
          <line x1="20" y1={20 + i * 20} x2="300" y2={20 + i * 20} stroke="#e4dfe8" />
        </g>
      ))}
      <path d="M20 100 H300 M160 10 V190" stroke={ink} fill="none" />
      <Label x={290} y={94}>
        x
      </Label>
      <Label x={170} y={20}>
        y
      </Label>
      <Label x={150} y={115}>
        0
      </Label>
    </g>
  )
}

function FunctionGraph({ kind }: { kind: string }) {
  const point = (x: number, y: number) => `${160 + x * 30},${100 - y * 20}`

  const quadratic = Array.from({ length: 51 }, (_, i) => {
    const x = 0.5 + i * 0.08
    return point(x, x * x - 5 * x + 6)
  }).join(' ')

  return (
    <Frame
      label={
        kind === 'algbr.quadratics'
          ? 'Quadratic graph with roots at 2 and 3'
          : kind === 'algbr.systems'
            ? 'Two lines intersecting at x equals 3 and y equals 2'
            : 'Graph of f of x equals 2x plus 1'
      }
    >
      <Axes />
      {kind === 'algbr.quadratics' ? (
        <>
          <polyline points={quadratic} fill="none" stroke={purple} strokeWidth="3" />
          {[2, 3].map((x) => (
            <g key={x}>
              <circle cx={160 + x * 30} cy="100" r="4" fill={green} />
              <Label x={160 + x * 30} y={120}>
                {x}
              </Label>
            </g>
          ))}
          <Label x={92} y={30}>
            y = x² - 5x + 6
          </Label>
        </>
      ) : kind === 'algbr.systems' ? (
        <>
          <polyline
            points={`${point(0.5, 4.5)} ${point(4.5, 0.5)}`}
            stroke={purple}
            strokeWidth="3"
            fill="none"
          />
          <polyline
            points={`${point(-3, -4)} ${point(4.5, 3.5)}`}
            stroke={green}
            strokeWidth="3"
            fill="none"
          />
          <circle cx="250" cy="60" r="5" fill={ink} />
          <Label x={252} y={47}>
            (3, 2)
          </Label>
          <Label x={65} y={25}>
            y = 5 - x
          </Label>
          <Label x={65} y={43}>
            y = x - 1
          </Label>
        </>
      ) : (
        <>
          <polyline
            points={`${point(-2.5, -4)} ${point(1.75, 4.5)}`}
            stroke={purple}
            strokeWidth="3"
            fill="none"
          />
          <circle cx="160" cy="80" r="4" fill={green} />
          <Label x={245} y={30}>
            y = 2x + 1
          </Label>
          <Label x={193} y={78}>
            (0, 1)
          </Label>
        </>
      )}
    </Frame>
  )
}

function Geometry({ kind }: { kind: string }) {
  return (
    <Frame label={`Geometric illustration of ${kind.replace('geo.', '')}`}>
      {kind === 'geo.circles' ? (
        <>
          <circle cx="160" cy="85" r="60" fill="#e5ddf1" stroke={purple} strokeWidth="2" />
          <path d="M100 85 H220" stroke={purple} strokeWidth="2" />
          <circle cx="160" cy="85" r="4" fill={ink} />
          <Label x={190} y={76}>
            r
          </Label>
          <Label x={160} y={106}>
            Diameter = 2r
          </Label>
          <Label x={160} y={170}>
            Area = πr²
          </Label>
        </>
      ) : kind === 'geo.pythagoras' ? (
        <>
          <path d="M70 155 L230 155 L70 35 Z" fill="#dfe9dc" stroke={green} strokeWidth="2" />
          <path d="M70 141 H84 V155" fill="none" stroke={ink} />
          <Label x={52} y={100}>
            3
          </Label>
          <Label x={150} y={174}>
            4
          </Label>
          <Label x={164} y={82}>
            5
          </Label>
          <Label x={160} y={20}>
            3² + 4² = 5²
          </Label>
        </>
      ) : kind === 'geo.triangles' ? (
        <>
          <path d="M15 130 L95 130 L55 60.72 Z" fill="#e5ddf1" stroke={purple} strokeWidth="2" />
          <path d="M120 130 L200 130 L160 30 Z" fill="#dfe9dc" stroke={green} strokeWidth="2" />
          <path d="M225 130 L305 130 L245 50 Z" fill="#f1e7ce" stroke={purple} strokeWidth="2" />
          <Label x={55} y={155}>
            Equilateral
          </Label>
          <Label x={160} y={155}>
            Isosceles
          </Label>
          <Label x={265} y={155}>
            Scalene
          </Label>
          <Label x={160} y={184}>
            Interior angles sum to 180°
          </Label>
        </>
      ) : kind === 'geo.angles' ? (
        <>
          {[45, 90, 135].map((angle, i) => {
            const x = 45 + i * 105
            const radians = (angle * Math.PI) / 180
            return (
              <g key={angle}>
                <path
                  d={`M${x + 38} 120 H${x} L${x + 38 * Math.cos(radians)} ${120 - 38 * Math.sin(radians)}`}
                  fill="none"
                  stroke={purple}
                  strokeWidth="3"
                />
                <Label x={x} y={150}>
                  {angle}°
                </Label>
              </g>
            )
          })}
          <Label x={45} y={174}>
            Acute
          </Label>
          <Label x={150} y={174}>
            Right
          </Label>
          <Label x={255} y={174}>
            Obtuse
          </Label>
        </>
      ) : kind === 'geo.volume' ? (
        <>
          <path d="M70 75 L210 75 L250 40 L110 40 Z" fill="#e5ddf1" stroke={purple} />
          <path d="M70 75 H210 V145 H70 Z" fill="#dfe9dc" stroke={purple} />
          <path d="M210 75 L250 40 V110 L210 145 Z" fill="#dde5ef" stroke={purple} />
          <Label x={140} y={162}>
            4 cm
          </Label>
          <Label x={264} y={65}>
            3 cm
          </Label>
          <Label x={52} y={110}>
            2 cm
          </Label>
          <Label x={160} y={188}>
            Volume = 24 cm³
          </Label>
        </>
      ) : (
        <>
          <rect
            x="70"
            y="30"
            width="180"
            height="120"
            fill={kind === 'geo.area' ? '#dfe9dc' : 'none'}
            stroke={purple}
            strokeWidth="3"
          />
          {kind === 'geo.area' &&
            Array.from({ length: 5 }, (_, i) => (
              <path key={i} d={`M${100 + i * 30} 30 V150`} stroke={green} opacity=".5" />
            ))}
          {kind === 'geo.area' &&
            Array.from({ length: 3 }, (_, i) => (
              <path key={i} d={`M70 ${60 + i * 30} H250`} stroke={green} opacity=".5" />
            ))}
          <Label x={160} y={20}>
            6 cm
          </Label>
          <Label x={48} y={95}>
            4 cm
          </Label>
          <Label x={160} y={180}>
            {kind === 'geo.area' ? 'Area = 24 cm²' : 'Perimeter = 20 cm'}
          </Label>
        </>
      )}
    </Frame>
  )
}

function NumberLine({ kind }: { kind: string }) {
  const spread = kind === 'stat.spread'
  const values = spread
    ? [
        [4, 5, 6],
        [1, 5, 9],
      ]
    : kind === 'stat.median'
      ? [[2, 5, 9]]
      : [[2, 4, 6, 8]]

  return (
    <Frame
      label={
        spread
          ? 'Two datasets with equal means and different ranges'
          : kind === 'stat.median'
            ? 'Median of 2, 5 and 9 is 5'
            : 'Mean of 2, 4, 6 and 8 is 5'
      }
    >
      {values.map((row, i) => {
        const y = 65 + i * 75
        return (
          <g key={i}>
            <path d={`M35 ${y} H285`} stroke={ink} />
            {Array.from({ length: 9 }, (_, j) => (
              <g key={j}>
                <path d={`M${40 + j * 30} ${y - 4} V${y + 4}`} stroke={ink} />
                <Label x={40 + j * 30} y={y + 20}>
                  {j + 1}
                </Label>
              </g>
            ))}
            {row.map((value) => (
              <circle key={value} cx={40 + (value - 1) * 30} cy={y - 10} r="5" fill={purple} />
            ))}
            <path
              d={`M160 ${y - 35} V${y + 5}`}
              stroke={green}
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <Label x={160} y={y - 40}>
              {spread
                ? `Mean = 5, range = ${i === 0 ? 2 : 8}`
                : kind === 'stat.median'
                  ? 'Median = 5'
                  : 'Mean = 5'}
            </Label>
          </g>
        )
      })}
    </Frame>
  )
}

export function MathematicalVisual({ conceptId }: { conceptId: string }) {
  if (!mathematicalVisualIds.some((id) => id === conceptId)) return null

  if (['algbr.functions', 'algbr.quadratics', 'algbr.systems'].includes(conceptId)) {
    return <FunctionGraph kind={conceptId} />
  }

  if (conceptId.startsWith('geo.')) {
    return <Geometry kind={conceptId} />
  }

  if (['stat.mean', 'stat.median', 'stat.spread'].includes(conceptId)) {
    return <NumberLine kind={conceptId} />
  }

  if (conceptId === 'algbr.inequalities') {
    return (
      <Frame label="Open circle at 3 and arrow to the right represent x greater than 3">
        <path d="M30 100 H290" stroke={ink} />
        {[0, 1, 2, 3, 4, 5, 6].map((n, i) => (
          <g key={n}>
            <path d={`M${40 + i * 40} 95 V105`} stroke={ink} />
            <Label x={40 + i * 40} y={125}>
              {n}
            </Label>
          </g>
        ))}
        <path
          d="M160 100 H290 L280 94 M290 100 L280 106"
          stroke={purple}
          strokeWidth="3"
          fill="none"
        />
        <circle cx="160" cy="100" r="6" fill="#fbf9f5" stroke={purple} strokeWidth="3" />
        <Label x={160} y={60}>
          x &gt; 3
        </Label>
        <Label x={160} y={165}>
          3 is excluded
        </Label>
      </Frame>
    )
  }

  if (conceptId === 'stat.mode') {
    return (
      <Frame label="Frequency chart showing 3 occurs twice, more than 2 or 5">
        <path d="M40 20 V160 H290" fill="none" stroke={ink} />
        {[1, 2, 1].map((frequency, i) => (
          <g key={i}>
            <rect
              x={65 + i * 75}
              y={160 - frequency * 55}
              width="45"
              height={frequency * 55}
              rx="3"
              fill={i === 1 ? purple : green}
            />
            <Label x={87 + i * 75} y={150 - frequency * 55}>
              {frequency}
            </Label>
            <Label x={87 + i * 75} y={180}>
              {[2, 3, 5][i]}
            </Label>
          </g>
        ))}
        <Label x={160} y={25}>
          Mode = 3
        </Label>
      </Frame>
    )
  }

  if (conceptId === 'stat.probability') {
    return (
      <Frame label="Six equally likely die outcomes, with three even outcomes highlighted">
        {[1, 2, 3, 4, 5, 6].map((n, i) => (
          <g key={n}>
            <rect
              x={20 + (i % 3) * 100}
              y={15 + Math.floor(i / 3) * 65}
              width="80"
              height="50"
              rx="8"
              fill={n % 2 === 0 ? '#dfe9dc' : '#e5ddf1'}
              stroke={n % 2 === 0 ? green : purple}
            />
            <Label x={60 + (i % 3) * 100} y={45 + Math.floor(i / 3) * 65}>
              {n}
              {n % 2 === 0 ? ' — even' : ''}
            </Label>
          </g>
        ))}
        <Label x={160} y={170}>
          P(even) = 3/6 = 1/2
        </Label>
      </Frame>
    )
  }

  return (
    <Frame label="Scatter plots showing positive and negative correlation">
      {[0, 1].map((group) => (
        <g key={group} transform={`translate(${group * 155}, 0)`}>
          <path d="M20 20 V150 H145" fill="none" stroke={ink} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <circle
              key={i}
              cx={32 + i * 19}
              cy={group === 0 ? 132 - i * 18 + (i % 2) * 8 : 35 + i * 18 + (i % 2) * 8}
              r="4"
              fill={group === 0 ? green : purple}
            />
          ))}
          <Label x={82} y={175}>
            {group === 0 ? 'Positive' : 'Negative'}
          </Label>
        </g>
      ))}
    </Frame>
  )
}
