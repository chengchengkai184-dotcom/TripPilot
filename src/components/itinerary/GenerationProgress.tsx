import type { GenerationProgress as GenerationProgressState } from '../../types/itinerary'

type GenerationProgressProps = {
  progress: GenerationProgressState
  isLoading: boolean
  onCancel: () => void
  onContinue: () => void
}

function GenerationProgress({
  progress,
  isLoading,
  onCancel,
  onContinue,
}: GenerationProgressProps) {
  if (progress.stage === 'idle') {
    return null
  }

  const percentage =
    progress.totalDays === 0
      ? progress.stage === 'outline-complete'
        ? 15
        : 0
      : Math.min((progress.completedDays / progress.totalDays) * 100, 100)

  return (
    <section className="panel generation-progress">
      <div className="generation-progress-top">
        <div>
          <span>生成进度</span>
          <strong>{progress.message}</strong>
        </div>
        <small>已等待 {progress.elapsedSeconds} 秒</small>
      </div>
      <div className="progress-track">
        <span className="progress-bar" style={{ width: `${percentage}%` }} />
      </div>
      <div className="generation-progress-bottom">
        <span>
          已完成 {progress.completedDays} / {progress.totalDays} 天
        </span>
        <div>
          {isLoading && (
            <button className="secondary-button" type="button" onClick={onCancel}>
              取消生成
            </button>
          )}
          {!isLoading && progress.stage === 'cancelled' && (
            <button className="primary-button" type="button" onClick={onContinue}>
              继续生成
            </button>
          )}
        </div>
      </div>
    </section>
  )
}

export default GenerationProgress
