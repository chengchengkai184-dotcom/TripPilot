type NavbarProps = {
  onComingSoon: () => void
}

function Navbar({ onComingSoon }: NavbarProps) {
  return (
    <header className="navbar">
      <div className="brand" aria-label="TripPilot">
        <span className="brand-mark">✈️</span>
        <span>TripPilot</span>
      </div>

      <nav className="nav-links" aria-label="主导航">
        <button className="nav-link active" type="button">
          预算规划
        </button>
        <button className="nav-link upcoming" type="button" onClick={onComingSoon}>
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
