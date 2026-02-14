import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { useTheme } from '../context/useTheme.js'

function LoginPage() {
  const { login } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const user = await login(username, password)

    if (!user) {
      setError('❌ البيانات غلط! تأكدي من الباسورد (123 للريسبشن والهاوس كيبنج)')
      return
    }

    if (user.role === 'admin') {
      navigate('/admin/dashboard')
    } else if (user.role === 'reception') {
      navigate('/reception/dashboard')
    } else if (user.role === 'housekeeper') {
      navigate('/housekeeper/dashboard')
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
              <label htmlFor="username">Username</label>
              <input
                type="text"
                id="username"
                placeholder="Username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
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
                    <th>Owner</th>
                    <th>Reception</th>
                    <th>Staff</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>admin / admin123</td>
                    <td>reception / 123</td>
                    <td>housekeeper / 123</td>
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

