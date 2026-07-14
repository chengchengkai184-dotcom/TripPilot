export type AppModule = 'budget' | 'itinerary'

type NavbarProps = {
  activeModule: AppModule
  onModuleChange: (module: AppModule) => void
  onComingSoon: () => void
}

function Navbar({
  activeModule,
  onModuleChange,
  onComingSoon,
}: NavbarProps) {
  return (
    <header className="navbar">
      <div className="brand" aria-label="TripPilot">
        <span className="brand-mark">✈️</span>
        <span>TripPilot</span>
      </div>

      <nav className="nav-links" aria-label="主导航">
        <button
          className={`nav-link ${activeModule === 'budget' ? 'active' : ''}`}
          type="button"
          onClick={() => onModuleChange('budget')}
        >
          预算规划
        </button>
        <button
          className={`nav-link ${activeModule === 'itinerary' ? 'active' : ''}`}
          type="button"
          onClick={() => onModuleChange('itinerary')}
        >
          AI行程
        </button>
        <button className="nav-link upcoming" type="button" onClick={onComingSoon}>
          摄影助手
        </button>
      </nav>
    </header>
  )
}

export default Navbar
