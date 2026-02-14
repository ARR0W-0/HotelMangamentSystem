import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { useTheme } from '../context/useTheme.js'

function LoginPage() {
  const { login } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const [loginValue, setLoginValue] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const user = await login(loginValue, password)

    if (!user) {
      setError('Invalid username/email or password. Use the demo credentials below.')
      return
    }

    // Backend returns roles: "Admin", "Receptionist", "Housekeeper"
    const role = (user.role || '').toLowerCase()
    
    if (role === 'admin') {
      navigate('/admin/dashboard')
    } else if (role === 'receptionist') {
      navigate('/reception/dashboard')
    } else if (role === 'housekeeper') {
      // Housekeeper role (keeping manager for backwards compatibility)
      navigate('/housekeeper/dashboard')
    } else {
      setError(`Unknown role: ${user.role}. Please contact support.`)
    }
  }

  return (
    <div className="login-page">
      <button
        type="button"
        className="theme-toggle"
        onClick={toggleTheme}
        title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
      >
        <i className={theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon'} />
        {theme === 'dark' ? 'Light' : 'Dark'}
      </button>
      <div className="login-wrapper">
        <div className="login-box">
          <h1 className="login-logo">Hotel Management</h1>
          <p className="login-subtitle">Sign in to access your dashboard</p>

          <form className="login-form-content" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="login">Username or Email</label>
              <input
                type="text"
                id="login"
                placeholder="e.g. admin or admin@hotel.local"
                required
                value={loginValue}
                onChange={(e) => setLoginValue(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                placeholder="Password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="login-submit-btn">
              Sign In
            </button>
            {error && (
              <p style={{ marginTop: '10px', color: '#f472b6', fontSize: '13px' }}>
                {error}
              </p>
            )}
          </form>

          <div className="demo-info-section">
            <h3 className="demo-heading">Demo Accounts</h3>
            <div className="demo-table-wrapper">
              <table className="demo-table">
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>Password</th>
                    <th>Role</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>admin</td>
                    <td>admin123</td>
                    <td>Admin</td>
                  </tr>
                  <tr>
                    <td>reception</td>
                    <td>123</td>
                    <td>Receptionist</td>
                  </tr>
                  <tr>
                    <td>housekeeper</td>
                    <td>123</td>
                    <td>Housekeeper</td>
                  </tr>
                  <tr>
                    <td>ZaidHumsi</td>
                    <td>homsi2003</td>
                    <td>Admin</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPage

