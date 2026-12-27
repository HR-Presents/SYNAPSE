import type { ReactNode } from 'react'

const purple = '#79649d'
const green = '#64846c'
const ink = '#302b38'

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg
      className="mathematical-visual"
      viewBox="0 0 320 200"
      role="img"
      aria-label={label}
      xmlns="http://www.w3.org/2000/svg"
    >
      <title>{label}</title>
      {children}
    </svg>
  )
}

function Acceleration() {
  return (
    <Frame label="Velocity-time graph showing constant acceleration of 3 metres per second squared">
      <path d="M45 25 V155 H290" fill="none" stroke={ink} strokeWidth="1.5" />

      {[0, 2, 4, 6].map((value) => (
        <g key={value}>
          <line x1="40" x2="280" y1={155 - value * 20} y2={155 - value * 20} stroke="#e6e0eb" />
          <text x="32" y={159 - value * 20} textAnchor="end" fontSize="11" fill={ink}>
            {value}
          </text>
        </g>
      ))}

      <path d="M45 155 L265 35" stroke={purple} strokeWidth="3" fill="none" />

      <path d="M45 35 H265 V155" stroke={green} strokeDasharray="5 4" fill="none" />

      <circle cx="265" cy="35" r="4" fill={purple} />

      <text x="45" y="15" fontSize="11" fill={ink}>
        Velocity (m/s)
      </text>

      <text x="155" y="173" textAnchor="middle" fontSize="11" fill={ink}>
        1
      </text>

      <text x="265" y="173" textAnchor="middle" fontSize="11" fill={ink}>
        2
      </text>

      <text x="165" y="191" textAnchor="middle" fontSize="11" fill={ink}>
        Time (s)
      </text>

      <text x="145" y="58" fontSize="12" fill={purple}>
        a = 3 m/s²
      </text>
    </Frame>
  )
}

function Forces() {
  return (
    <Frame label="A two kilogram object accelerating under a six newton net force">
      <rect
        x="35"
        y="55"
        width="110"
        height="85"
        rx="8"
        fill="#e5ddf1"
        stroke={purple}
        strokeWidth="2"
      />

      <text x="90" y="102" textAnchor="middle" fontSize="18" fill={purple}>
        2 kg
      </text>

      <path d="M145 97 H285 L273 88 M285 97 L273 106" fill="none" stroke={green} strokeWidth="3" />

      <text x="215" y="80" textAnchor="middle" fontSize="14" fill={ink}>
        Net force = 6 N
      </text>

      <text x="160" y="174" textAnchor="middle" fontSize="15" fill={ink}>
        a = F / m = 3 m/s²
      </text>
    </Frame>
  )
}

function Waves() {
  const points = Array.from({ length: 281 }, (_, i) => {
    const x = 20 + i
    const y = 100 - 38 * Math.sin((i / 140) * Math.PI * 2)
    return `${x},${y}`
  }).join(' ')

  return (
    <Frame label="Transverse wave showing wavelength and amplitude">
      <path d="M20 100 H300" stroke={ink} strokeDasharray="4 4" opacity=".45" />

      <polyline points={points} fill="none" stroke={purple} strokeWidth="3" />

      <path d="M55 42 H195 M55 35 V49 M195 35 V49" fill="none" stroke={green} strokeWidth="1.5" />

      <text x="125" y="30" textAnchor="middle" fontSize="12" fill={ink}>
        Wavelength
      </text>

      <path d="M55 62 V100 M50 62 H60 M50 100 H60" stroke={green} strokeWidth="1.5" fill="none" />

      <text x="64" y="85" fontSize="11" fill={ink}>
        Amplitude
      </text>

      <text x="160" y="177" textAnchor="middle" fontSize="12" fill={ink}>
        Equilibrium position shown by dashed line
      </text>
    </Frame>
  )
}

function Circuit() {
  return (
    <Frame label="Closed circuit with a six volt source and three ohm resistor producing two amperes">
      <path
        d="M140 150 H45 V40 H120 M200 40 H275 V150 H180"
        stroke={ink}
        strokeWidth="2"
        fill="none"
      />

      <rect x="120" y="28" width="80" height="24" fill="#e5ddf1" stroke={purple} strokeWidth="2" />

      <text x="160" y="20" textAnchor="middle" fontSize="13" fill={ink}>
        3 Ω
      </text>

      <path d="M140 130 V170 M180 138 V162" stroke={ink} strokeWidth="3" />

      <text x="127" y="125" fontSize="13" fill={ink}>
        +
      </text>
      <text x="180" y="125" fontSize="13" fill={ink}>
        −
      </text>

      <path d="M65 40 H95 L88 34 M95 40 L88 46" stroke={green} strokeWidth="2" fill="none" />

      <text x="160" y="95" textAnchor="middle" fontSize="17" fill={purple}>
        I = 2 A
      </text>

      <text x="160" y="188" textAnchor="middle" fontSize="13" fill={ink}>
        Ideal 6 V source
      </text>
    </Frame>
  )
}

function Label({
  x,
  y,
  children,
  size = 12,
}: {
  x: number
  y: number
  children: ReactNode
  size?: number
}) {
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={size} fill={ink}>
      {children}
    </text>
  )
}

function Atom() {
  return (
    <Frame label="Carbon-12 atom with six protons, six neutrons and six electrons">
      <circle cx="160" cy="85" r="68" fill="#f2edf7" />
      <circle cx="160" cy="85" r="48" fill="#e5ddf1" />
      <circle cx="160" cy="85" r="26" fill="#c8b6de" />

      {Array.from({ length: 12 }, (_, i) => (
        <circle
          key={i}
          cx={160 + Math.cos((i * Math.PI) / 6) * 17}
          cy={85 + Math.sin((i * Math.PI) / 6) * 17}
          r="5"
          fill={i % 2 === 0 ? purple : green}
        />
      ))}

      <Label x={160} y={90} size={11}>
        C
      </Label>

      <path d="M186 85 H230 L250 65" fill="none" stroke={ink} />

      <Label x={258} y={52} size={11}>
        Nucleus
      </Label>
      <Label x={160} y={166}>
        6 protons + 6 neutrons
      </Label>
      <Label x={160} y={183}>
        6 electrons in surrounding cloud
      </Label>
      <Label x={160} y={13} size={10}>
        Schematic electron cloud
      </Label>
    </Frame>
  )
}

function Bonding() {
  return (
    <Frame label="Comparison of ionic attraction and covalent electron sharing">
      <Label x={160} y={19}>
        Ionic bonding
      </Label>

      <circle cx="90" cy="59" r="27" fill="#e5ddf1" stroke={purple} />
      <circle cx="230" cy="59" r="27" fill="#dfe9dc" stroke={green} />

      <Label x={90} y={64} size={19}>
        Na⁺
      </Label>
      <Label x={230} y={64} size={19}>
        Cl⁻
      </Label>

      <path d="M118 59 H202" stroke={ink} strokeDasharray="4 4" />

      <Label x={160} y={98} size={11}>
        Opposite charges attract
      </Label>

      <line x1="25" y1="108" x2="295" y2="108" stroke="#ddd5e5" />

      <Label x={160} y={126}>
        Covalent bonding
      </Label>

      <circle cx="141" cy="156" r="27" fill="#e5ddf1" fillOpacity=".8" stroke={purple} />
      <circle cx="179" cy="156" r="27" fill="#dfe9dc" fillOpacity=".8" stroke={green} />

      <Label x={128} y={161}>
        H
      </Label>
      <Label x={192} y={161}>
        H
      </Label>

      <circle cx="157" cy="153" r="3" fill={ink} />
      <circle cx="163" cy="159" r="3" fill={ink} />

      <Label x={160} y={194} size={11}>
        Shared electron pair
      </Label>
    </Frame>
  )
}

function Molecule({ x, y, kind }: { x: number; y: number; kind: 'H2' | 'O2' | 'H2O' }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {kind === 'H2O' ? (
        <>
          <path d="M0 0 L-15 15 M0 0 L15 15" stroke={ink} strokeWidth="3" />
          <circle r="12" fill="#b96f6f" />
          <circle cx="-15" cy="15" r="8" fill="#ddd5eb" stroke={purple} />
          <circle cx="15" cy="15" r="8" fill="#ddd5eb" stroke={purple} />
        </>
      ) : (
        <>
          <line x1="-9" x2="9" stroke={ink} strokeWidth="3" />
          {[-10, 10].map((cx) => (
            <circle
              key={cx}
              cx={cx}
              r={kind === 'O2' ? 11 : 8}
              fill={kind === 'O2' ? '#b96f6f' : '#ddd5eb'}
              stroke={kind === 'O2' ? '#995555' : purple}
            />
          ))}
        </>
      )}
    </g>
  )
}

function Reaction() {
  return (
    <Frame label="Balanced reaction of two hydrogen molecules and one oxygen molecule producing two water molecules">
      <Label x={76} y={22}>
        Reactants
      </Label>
      <Label x={250} y={22}>
        Products
      </Label>

      <Molecule x={45} y={55} kind="H2" />
      <Molecule x={105} y={55} kind="H2" />
      <Molecule x={75} y={105} kind="O2" />

      <path d="M138 80 H192 L182 72 M192 80 L182 88" fill="none" stroke={green} strokeWidth="3" />

      <Molecule x={250} y={50} kind="H2O" />
      <Molecule x={250} y={110} kind="H2O" />

      <Label x={160} y={151} size={17}>
        2H₂ + O₂ → 2H₂O
      </Label>
      <Label x={160} y={171}>
        4 H atoms and 2 O atoms on each side
      </Label>

      <circle cx="75" cy="188" r="5" fill="#ddd5eb" stroke={purple} />
      <Label x={112} y={192} size={10}>
        Hydrogen
      </Label>
      <circle cx="190" cy="188" r="5" fill="#b96f6f" />
      <Label x={225} y={192} size={10}>
        Oxygen
      </Label>
    </Frame>
  )
}

function ActivationEnergy() {
  return (
    <Frame label="Reaction energy profile comparing lower catalysed and higher uncatalysed activation energy">
      <path d="M30 18 V160 H300" stroke={ink} fill="none" />

      <path
        d="M35 115 C80 115 95 28 155 28 S225 140 290 140"
        stroke={purple}
        strokeWidth="3"
        fill="none"
      />

      <path
        d="M35 115 C80 115 95 75 155 75 S225 140 290 140"
        stroke={green}
        strokeWidth="3"
        strokeDasharray="6 3"
        fill="none"
      />

      <Label x={155} y={19} size={11}>
        Higher barrier
      </Label>
      <Label x={155} y={94} size={11}>
        Lower barrier
      </Label>
      <Label x={65} y={132} size={10}>
        Reactants
      </Label>
      <Label x={263} y={132} size={10}>
        Products
      </Label>
      <Label x={14} y={12} size={10}>
        E
      </Label>
      <Label x={165} y={175}>
        Reaction progress
      </Label>

      <line x1="38" x2="58" y1="190" y2="190" stroke={purple} strokeWidth="3" />
      <Label x={109} y={194} size={10}>
        Uncatalysed
      </Label>

      <line
        x1="175"
        x2="195"
        y1="190"
        y2="190"
        stroke={green}
        strokeWidth="3"
        strokeDasharray="4 2"
      />
      <Label x={245} y={194} size={10}>
        Catalysed
      </Label>
    </Frame>
  )
}

function Cell() {
  return (
    <Frame label="Simplified animal cell showing cell membrane, nucleus, cytoplasm and mitochondria">
      <ellipse cx="160" cy="95" rx="120" ry="72" fill="#dfe9dc" stroke={green} strokeWidth="3" />

      <circle cx="125" cy="95" r="36" fill="#e5ddf1" stroke={purple} strokeWidth="2" />
      <circle cx="125" cy="95" r="11" fill="#b7a1ce" />
      <Label x={125} y={100} size={11}>
        Nucleus
      </Label>

      {[
        [200, 60],
        [220, 120],
        [80, 140],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <ellipse rx="22" ry="10" fill="#ecdcb8" stroke="#9a7941" />
          <path d="M-15 0 Q-10 -10 -5 0 T5 0 T15 0" stroke="#9a7941" fill="none" />
        </g>
      ))}

      <Label x={215} y={95} size={11}>
        Cytoplasm
      </Label>
      <path d="M220 130 L260 171" stroke={ink} fill="none" />
      <Label x={248} y={185} size={11}>
        Mitochondrion
      </Label>

      <path d="M75 40 L45 15" stroke={ink} fill="none" />
      <Label x={78} y={13} size={11}>
        Cell membrane
      </Label>

      <Label x={85} y={185} size={10}>
        Not to scale
      </Label>
    </Frame>
  )
}

function Membrane() {
  return (
    <Frame label="Simple diffusion across a membrane from higher to lower concentration">
      <Label x={75} y={19}>
        Higher concentration
      </Label>
      <Label x={245} y={19}>
        Lower concentration
      </Label>

      {Array.from({ length: 10 }, (_, i) => (
        <g key={i}>
          <circle cx="145" cy={35 + i * 14} r="5" fill={purple} />
          <circle cx="175" cy={35 + i * 14} r="5" fill={purple} />
          <path d={`M150 ${35 + i * 14} H158 M170 ${35 + i * 14} H162`} stroke={purple} />
        </g>
      ))}

      {Array.from({ length: 12 }, (_, i) => (
        <circle
          key={i}
          cx={35 + (i % 4) * 25}
          cy={47 + Math.floor(i / 4) * 43}
          r="5"
          fill={green}
        />
      ))}

      {[
        [220, 50],
        [260, 130],
        [280, 80],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill={green} />
      ))}

      <path d="M112 105 H210 L200 98 M210 105 L200 112" stroke={ink} strokeWidth="2" fill="none" />

      <Label x={160} y={182}>
        Net movement down concentration gradient
      </Label>
      <Label x={160} y={195} size={10}>
        Example: oxygen; no direct ATP input
      </Label>
    </Frame>
  )
}

function DNA() {
  const strand = (phase: number) =>
    Array.from({ length: 161 }, (_, i) => {
      const x = 160 + 48 * Math.sin(i / 22 + phase)
      return `${x},${15 + i}`
    }).join(' ')

  return (
    <Frame label="DNA double helix with complementary adenine thymine and guanine cytosine base pairs">
      {Array.from({ length: 11 }, (_, i) => {
        const t = i * 15
        const x1 = 160 + 48 * Math.sin(t / 22)
        const x2 = 160 + 48 * Math.sin(t / 22 + Math.PI)

        return (
          <line
            key={i}
            x1={x1}
            x2={x2}
            y1={15 + t}
            y2={15 + t}
            stroke={i % 2 === 0 ? '#b7a1ce' : '#91ad95'}
            strokeWidth="5"
          />
        )
      })}

      <polyline points={strand(0)} stroke={purple} strokeWidth="4" fill="none" />
      <polyline points={strand(Math.PI)} stroke={green} strokeWidth="4" fill="none" />

      <Label x={48} y={70} size={11}>
        Sugar-phosphate
      </Label>
      <Label x={48} y={84} size={11}>
        backbones
      </Label>

      <Label x={265} y={70}>
        A — T
      </Label>
      <Label x={265} y={94}>
        G — C
      </Label>
      <Label x={265} y={113} size={10}>
        Base pairing
      </Label>

      <Label x={160} y={194}>
        Complementary DNA strands
      </Label>
    </Frame>
  )
}

function Inheritance() {
  const genotypes = ['AA', 'Aa', 'Aa', 'aa']

  return (
    <Frame label="Punnett square for Aa crossed with Aa showing genotype ratio one to two to one">
      <Label x={160} y={16}>
        Aa × Aa
      </Label>

      <Label x={125} y={38}>
        A
      </Label>
      <Label x={195} y={38}>
        a
      </Label>
      <Label x={73} y={78}>
        A
      </Label>
      <Label x={73} y={133}>
        a
      </Label>

      {genotypes.map((genotype, i) => {
        const x = 90 + (i % 2) * 70
        const y = 45 + Math.floor(i / 2) * 55

        return (
          <g key={i}>
            <rect
              x={x}
              y={y}
              width="70"
              height="55"
              fill={genotype === 'Aa' ? '#dfe9dc' : '#e5ddf1'}
              stroke={purple}
            />
            <Label x={x + 35} y={y + 33} size={18}>
              {genotype}
            </Label>
          </g>
        )
      })}

      <Label x={160} y={174}>
        25% AA · 50% Aa · 25% aa
      </Label>
      <Label x={160} y={192} size={11}>
        Expected probabilities, not guaranteed outcomes
      </Label>
    </Frame>
  )
}
export function ScientificVisual({ conceptId }: { conceptId: string }) {
  switch (conceptId) {
    case 'phys.acceleration':
      return <Acceleration />
    case 'phys.forces':
      return <Forces />
    case 'phys.waves':
      return <Waves />
    case 'phys.electricity':
      return <Circuit />
    case 'chem.atoms':
      return <Atom />
    case 'chem.bonding':
      return <Bonding />
    case 'chem.reactions':
      return <Reaction />
    case 'chem.rates':
      return <ActivationEnergy />
    case 'bio.cells':
      return <Cell />
    case 'bio.membranes':
      return <Membrane />
    case 'bio.dna':
      return <DNA />
    case 'bio.inheritance':
      return <Inheritance />
    default:
      return null
  }
}
