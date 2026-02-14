import { NavLink, Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { useTheme } from '../context/useTheme.js'

function AdminLayout() {
  const { currentUser, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()

  // Backend returns: "Admin", "Receptionist", "Manager"
  const userRole = (currentUser?.role || '').toLowerCase()
  
  if (currentUser && userRole !== 'admin') {
    return <Navigate to={userRole === 'receptionist' ? '/reception/dashboard' : '/housekeeper/dashboard'} replace />
  }

  const initials =
    currentUser?.fullName
      ?.split(' ')
      .map((n) => n[0])
      .join('') ?? ''

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>🏨 Hotel MS</h2>
          <span>Luxury Admin Panel</span>
        </div>
        <nav className="sidebar-menu">
          <div className="menu-label">Main</div>
          <NavLink to="/admin/dashboard" className="menu-item">
            <i className="fas fa-th-large" /> Dashboard
          </NavLink>
          <div className="menu-label">Management</div>
          <NavLink to="/admin/staff" className="menu-item">
            <i className="fas fa-users" /> Staff Management
          </NavLink>
          <NavLink to="/admin/rooms" className="menu-item">
            <i className="fas fa-door-open" /> Room Management
          </NavLink>
          <NavLink to="/admin/guests" className="menu-item">
            <i className="fas fa-user-friends" /> Guests
          </NavLink>
          <NavLink to="/admin/bookings" className="menu-item">
            <i className="fas fa-calendar-check" /> All Bookings
          </NavLink>
          <div className="menu-label">Reports</div>
          <NavLink to="/admin/reports" className="menu-item">
            <i className="fas fa-chart-bar" /> Reports
          </NavLink>
          <NavLink to="/admin/attendance" className="menu-item">
            <i className="fas fa-clock" /> Staff Attendance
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
              <h4>{currentUser?.fullName}</h4>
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

export default AdminLayout

