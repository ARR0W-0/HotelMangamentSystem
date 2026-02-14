import { NavLink, Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { useTheme } from '../context/useTheme.js'

function ReceptionLayout() {
  const { currentUser, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()

  // Backend returns: "Admin", "Receptionist", "Manager"
  const userRole = (currentUser?.role || '').toLowerCase()
  
  if (currentUser && userRole !== 'receptionist' && userRole !== 'admin') {
    return <Navigate to={userRole === 'manager' ? '/housekeeper/dashboard' : '/admin/dashboard'} replace />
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
          <span>Reception Panel</span>
        </div>
        <nav className="sidebar-menu">
          <div className="menu-label">Main</div>
          <NavLink to="/reception/dashboard" className="menu-item">
            <i className="fas fa-th-large" /> Dashboard
          </NavLink>
          <div className="menu-label">Bookings</div>
          <NavLink to="/reception/bookings" className="menu-item">
            <i className="fas fa-calendar-plus" /> New Booking
          </NavLink>
          <NavLink to="/reception/manage" className="menu-item">
            <i className="fas fa-calendar-check" /> Manage Bookings
          </NavLink>
          <div className="menu-label">Operations</div>
          <NavLink to="/reception/checkin" className="menu-item">
            <i className="fas fa-sign-in-alt" /> Check-In
          </NavLink>
          <NavLink to="/reception/checkout" className="menu-item">
            <i className="fas fa-sign-out-alt" /> Check-Out
          </NavLink>
          <NavLink to="/reception/rooms" className="menu-item">
            <i className="fas fa-door-open" /> Room Availability
          </NavLink>
          <NavLink to="/reception/guests" className="menu-item">
            <i className="fas fa-users" /> Guests
          </NavLink>
          <div className="menu-label">Attendance</div>
          <NavLink to="/reception/attendance" className="menu-item">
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

export default ReceptionLayout
