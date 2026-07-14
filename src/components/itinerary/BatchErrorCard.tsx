import type { BatchGenerationError } from '../../types/itinerary'

type BatchErrorCardProps = {
  error: BatchGenerationError
  isLoading: boolean
  onRetry: (days: number[]) => void
}

function BatchErrorCard({ error, isLoading, onRetry }: BatchErrorCardProps) {
  return (
    <article className="batch-error-card">
      <div>
        <strong>
          Day {error.startDay}–{error.endDay}生成失败
        </strong>
        <p>{error.message}</p>
      </div>
      <button
        className="secondary-button"
        type="button"
        onClick={() => onRetry(error.dayNumbers)}
        disabled={isLoading}
      >
        重新生成这一批
      </button>
    </article>
  )
}

export default BatchErrorCard
