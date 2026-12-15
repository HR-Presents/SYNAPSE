interface LearningIllustrationProps {
  topicId: string
}

export function LearningIllustration({ topicId }: LearningIllustrationProps) {
  return (
    <div className="learning-illustration" aria-hidden="true">
      <svg viewBox="0 0 160 115">
        {topicId === 'linux' ? (
          <>
            <ellipse cx="80" cy="102" rx="59" ry="6" fill="#C9B9DE" />
            <rect x="26" y="14" width="108" height="76" rx="9" fill="#554766" />
            <rect x="33" y="21" width="94" height="61" rx="4" fill="#75618E" />
            <path
              d="M47 37L58 48L47 59M67 59H94"
              fill="none"
              stroke="#F4EBFC"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path d="M26 90H134L151 102H9Z" fill="#B5A3CE" stroke="#79649D" strokeWidth="2" />
            <path d="M65 93H95L101 98H59Z" fill="#E5DDEF" />
          </>
        ) : (
          <>
            <circle cx="80" cy="57" r="43" fill="#F4E6D6" stroke="#B78975" strokeWidth="2.5" />
            <ellipse cx="80" cy="57" rx="20" ry="43" fill="none" stroke="#B78975" strokeWidth="2" />
            <path
              d="M37 57H123M45 32Q80 48 115 32M45 82Q80 66 115 82"
              fill="none"
              stroke="#B78975"
              strokeWidth="2"
            />
            <path
              d="M18 28L80 57L143 86M80 57L135 15M80 57L24 97"
              stroke="#79649D"
              strokeWidth="3"
            />
            {[
              [18, 28],
              [80, 57],
              [143, 86],
              [135, 15],
              [24, 97],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="8" fill="#B7A5D2" stroke="#79649D" strokeWidth="2" />
            ))}
          </>
        )}
      </svg>
    </div>
  )
}

export function WorkflowIllustration({ stage }: { stage: string }) {
  return (
    <svg className="workflow-illustration" viewBox="0 0 160 115" aria-hidden="true">
      {stage === '01' ? (
        <>
          <path
            d="M76 18C56 4 32 20 35 40C12 48 20 80 42 80C44 103 70 104 80 87C93 103 120 91 117 75C140 57 126 33 112 32C109 10 86 9 76 18Z"
            fill="#B9A7D6"
            stroke="#79649D"
            strokeWidth="3"
          />
          <path
            d="M76 18V87M37 40Q57 33 63 49M42 80Q65 81 63 61M112 32Q92 29 90 48"
            fill="none"
            stroke="#79649D"
            strokeWidth="3"
          />
          <circle
            cx="105"
            cy="64"
            r="23"
            fill="#EDE6F4"
            fillOpacity=".65"
            stroke="#79649D"
            strokeWidth="5"
          />
          <path d="M122 81L144 103" stroke="#79649D" strokeWidth="12" strokeLinecap="round" />
          <path d="M122 81L144 103" stroke="#D99A83" strokeWidth="6" strokeLinecap="round" />
        </>
      ) : stage === '02' ? (
        <>
          <path
            d="M15 25H45C35 4 66 4 57 25H82V48C104 39 104 69 82 60V92H15V68C36 77 36 46 15 55Z"
            fill="#B9A7D6"
            stroke="#79649D"
            strokeWidth="3"
          />
          <path
            d="M88 30H116C107 9 138 9 129 30H147V94H123C132 74 101 74 110 94H88V66C67 76 67 45 88 55Z"
            fill="#D9A58E"
            stroke="#A77965"
            strokeWidth="3"
          />
        </>
      ) : stage === '03' ? (
        <>
          <path
            d="M13 31Q45 15 80 39Q115 15 147 31V100Q110 89 80 107Q48 89 13 100Z"
            fill="#A7BDAA"
            stroke="#6E8876"
            strokeWidth="3"
          />
          <path
            d="M22 21Q50 12 80 34Q110 12 138 21V90Q110 81 80 101Q50 81 22 90Z"
            fill="#FBF5E8"
            stroke="#6E8876"
            strokeWidth="3"
          />
          <path
            d="M80 34V101M36 42L64 50M36 61L64 69M96 50L124 42M96 69L124 61"
            stroke="#6E8876"
            strokeWidth="3"
          />
          <path d="M80 20Q63 3 80 0Q97 3 80 20" fill="#D3B574" />
        </>
      ) : (
        <>
          <path
            d="M39 21H15V49Q15 73 49 73M121 21H145V49Q145 73 111 73"
            fill="none"
            stroke="#A88A51"
            strokeWidth="9"
          />
          <path
            d="M38 12H122V49Q122 78 80 84Q38 78 38 49Z"
            fill="#D5B574"
            stroke="#A88A51"
            strokeWidth="3"
          />
          <path
            d="M80 27L88 43L107 46L93 59L96 78L80 69L64 78L67 59L53 46L72 43Z"
            fill="#FFF3CF"
            stroke="#A88A51"
            strokeWidth="2"
          />
          <path d="M80 84V102M55 105H105" stroke="#A88A51" strokeWidth="9" />
        </>
      )}
    </svg>
  )
}
