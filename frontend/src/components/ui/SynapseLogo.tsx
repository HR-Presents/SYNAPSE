export function SynapseLogo() {
  return (
    <span className="synapse-logo">
      <img
        src={`${import.meta.env.BASE_URL}synapse.svg`}
        width={42}
        height={42}
        alt=""
        aria-hidden="true"
      />
      <span className="synapse-wordmark">
        synapse<span>.</span>
      </span>
    </span>
  )
}
