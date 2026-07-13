import type { BudgetDetails } from '../types/budget'
import { analyzeBudget } from '../utils/budget'

type BudgetAnalysisProps = {
  details: BudgetDetails
}

function BudgetAnalysis({ details }: BudgetAnalysisProps) {
  const analysis = analyzeBudget(details)

  return (
    <section className="panel analysis-card">
      <div className="section-heading">
        <span>预算状态</span>
        <small>{analysis.rating}</small>
      </div>

      <strong>{analysis.status}</strong>
      <p>{analysis.conclusion}</p>

      <div className="attention">
        <span>重点关注</span>
        <strong>{analysis.attention}</strong>
      </div>

      <div className="suggestions">
        <span>建议</span>
        <ul>
          {analysis.suggestions.map((suggestion) => (
            <li key={suggestion}>{suggestion}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export default BudgetAnalysis
