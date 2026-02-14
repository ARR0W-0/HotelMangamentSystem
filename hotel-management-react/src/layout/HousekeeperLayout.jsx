import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { useTheme } from '../context/useTheme.js'

function HousekeeperLayout() {
  const { currentUser, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()

  const initials =
    currentUser?.name
      ?.split(' ')
      .map((n) => n[0])
      .join('') ?? ''

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>🏨 Hotel MS</h2>
          <span>Housekeeping Panel</span>
        </div>
        <nav className="sidebar-menu">
          <div className="menu-label">Main</div>
          <NavLink to="/housekeeper/dashboard" className="menu-item">
            <i className="fas fa-th-large" /> Dashboard
          </NavLink>
          <div className="menu-label">Tasks</div>
          <NavLink to="/housekeeper/rooms" className="menu-item">
            <i className="fas fa-door-open" /> Room Status
          </NavLink>
          <NavLink to="/housekeeper/tasks" className="menu-item">
            <i className="fas fa-tasks" /> Cleaning Tasks
          </NavLink>
        </nav>
        <div className="sidebar-footer">
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
          >
            <i className={theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon'} />
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
          <div className="user-info">
            <div className="user-avatar">{initials}</div>
            <div className="user-details">
              <h4>{currentUser?.name}</h4>
              <span>{currentUser?.role}</span>
            </div>
          </div>
          <button
            type="button"
            className="logout-link"
            onClick={logout}
          >
            <i className="fas fa-sign-out-alt" /> Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  )
}

export default HousekeeperLayout
