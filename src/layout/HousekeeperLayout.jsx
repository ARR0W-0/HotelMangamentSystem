import { NavLink, Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { useTheme } from '../context/useTheme.js'

function HousekeeperLayout() {
  const { currentUser, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()

  // Backend returns: "Admin", "Receptionist", "Housekeeper"
  const userRole = (currentUser?.role || '').toLowerCase()
  
  if (currentUser && userRole !== 'housekeeper' && userRole !== 'admin') {
    return <Navigate to={userRole === 'receptionist' ? '/reception/dashboard' : '/admin/dashboard'} replace />
  }

  const initials =
    currentUser?.fullName
      ?.split(' ')
      ?.map((n) => n[0])
      ?.join('') ?? ''

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>🏨 Hotel MS</h2>
          <span>Housekeeper Panel</span>
        </div>
        <nav className="sidebar-menu">
          <div className="menu-label">Main</div>
          <NavLink to="/housekeeper/dashboard" className="menu-item">
            <i className="fas fa-th-large" /> Dashboard
          </NavLink>
          <div className="menu-label">Tasks</div>
          <NavLink to="/housekeeper/tasks" className="menu-item">
            <i className="fas fa-tasks" /> My Tasks
          </NavLink>
          <NavLink to="/housekeeper/rooms" className="menu-item">
            <i className="fas fa-door-open" /> Room Status
          </NavLink>
          <div className="menu-label">Attendance</div>
          <NavLink to="/housekeeper/attendance" className="menu-item">
            <i className="fas fa-clock" /> My Attendance
          </NavLink>
        </nav>
        <div className="sidebar-footer">
          <button type="button" className="theme-toggle" onClick={toggleTheme} title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}>
            <i className={theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon'} />
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
          <div className="user-info">
            <div className="user-avatar">{initials}</div>
            <div className="user-details">
              <h4>{currentUser?.fullName}</h4>
              <span>{currentUser?.role}</span>
            </div>
          </div>
          <button type="button" className="logout-link" onClick={logout}>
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
