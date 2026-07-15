import { memo } from 'react'
import type { ItineraryOutline } from '../../types/itinerary'

type RouteOverviewProps = {
  outline: ItineraryOutline | null
}

function RouteOverview({ outline }: RouteOverviewProps) {
  if (outline === null) {
    return null
  }

  return (
    <section className="panel route-card">
      <div className="section-heading">
        <span>路线概览</span>
        <small>城市顺序与停留天数</small>
      </div>
      <div className="route-line">
        {(outline.route.length > 0
          ? outline.route
          : outline.cities.map((city) => city.name)
        ).map((city) => (
          <strong key={city}>{city}</strong>
        ))}
      </div>
      <div className="city-timeline">
        {outline.cities.map((city) => (
          <div key={city.name}>
            <span>{city.name}</span>
            <strong>{city.days}天</strong>
            <small>{city.reason}</small>
          </div>
        ))}
      </div>
      {outline.warning !== '' && <p className="route-warning">{outline.warning}</p>}
    </section>
  )
}

export default memo(RouteOverview)
