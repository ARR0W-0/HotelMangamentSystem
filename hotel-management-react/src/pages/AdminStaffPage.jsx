import { useMemo, useState } from 'react'
import { users } from '../data/hotelData.js'
import Modal from '../components/Modal.jsx'

function AdminStaffPage() {
  const [roleFilter, setRoleFilter] = useState('all')
  const [showAddStaff, setShowAddStaff] = useState(false)
  const [form, setForm] = useState({ name: '', role: 'reception', email: '', username: '', password: '' })
  const [createError, setCreateError] = useState('')

  const [staff, setStaff] = useState(() => users)

  const filteredStaff = useMemo(() => {
    return staff.filter((u) => {
      const matchesRole = roleFilter === 'all' || u.role === roleFilter
      return matchesRole
    })
  }, [staff, roleFilter])

  const totalStaff = staff.length
  const adminCount = staff.filter((s) => s.role === 'admin').length
  const receptionCount = staff.filter((s) => s.role === 'reception').length
  const housekeeperCount = staff.filter((s) => s.role === 'housekeeper').length

  const handleFormChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
  }

  const handleAddStaff = (e) => {
    e.preventDefault()
    setCreateError('')

    const name = form.name.trim()
    const email = form.email.trim()
    const username = form.username.trim()
    const password = form.password.trim()
    
    if (!name || !email || !username || !password) {
      setCreateError('All fields are required.')
      return
    }

    if (staff.some((s) => s.username === username)) {
      setCreateError('Username already exists.')
      return
    }

    const nextId = Math.max(0, ...staff.map((s) => s.id)) + 1
    setStaff((prev) => [
      {
        id: nextId,
        name,
        role: form.role,
        email,
        username,
        password,
      },
      ...prev,
    ])
    setForm({ name: '', role: 'reception', email: '', username: '', password: '' })
    setShowAddStaff(false)
  }

  return (
    <>
      <div className="header">
        <div className="header-left">
          <h1>Staff Management</h1>
          <p>Manage your hotel staff members</p>
        </div>
        <div className="header-right">
          <button className="btn-primary" type="button" onClick={() => setShowAddStaff(true)}>
            <i className="fas fa-plus" /> Add User
          </button>
        </div>
      </div>

      <Modal isOpen={showAddStaff} onClose={() => setShowAddStaff(false)} title="Add User">
        <form onSubmit={handleAddStaff} style={{ display: 'grid', gap: 15 }}>
          <div className="form-group">
            <label htmlFor="staffName">Full Name</label>
            <input
              id="staffName"
              type="text"
              value={form.name}
              onChange={handleFormChange('name')}
              placeholder="Sarah Johnson"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="staffEmail">Email</label>
            <input
              id="staffEmail"
              type="email"
              value={form.email}
              onChange={handleFormChange('email')}
              placeholder="staff@hotel.com"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="staffUsername">Username</label>
            <input
              id="staffUsername"
              type="text"
              value={form.username}
              onChange={handleFormChange('username')}
              placeholder="sarah.johnson"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="staffPassword">Password</label>
            <input
              id="staffPassword"
              type="password"
              value={form.password}
              onChange={handleFormChange('password')}
              placeholder="Enter password"
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="staffRole">Role</label>
            <select id="staffRole" value={form.role} onChange={handleFormChange('role')}>
              <option value="admin">Admin</option>
              <option value="reception">Reception</option>
              <option value="housekeeper">Housekeeper</option>
            </select>
          </div>
          {createError && <p style={{ color: 'var(--accent-pink)', margin: '10px 0' }}>{createError}</p>}
          <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
            <button className="btn-primary" type="submit" style={{ flex: 1 }}>
              Save User
            </button>
            <button className="btn-primary" type="button" onClick={() => setShowAddStaff(false)} style={{ flex: 1 }}>
              Cancel
            </button>
          </div>
        </form>
      </Modal>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>{totalStaff}</h3>
          <p>Total Users</p>
        </div>
        <div className="stat-card">
          <h3>{adminCount}</h3>
          <p>Admins</p>
        </div>
        <div className="stat-card">
          <h3>{receptionCount}</h3>
          <p>Receptionists</p>
        </div>
        <div className="stat-card">
          <h3>{housekeeperCount}</h3>
          <p>Housekeepers</p>
        </div>
      </div>

      <div className="table-container" style={{ marginTop: 30 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 20,
          }}
        >
          <h3 style={{ color: 'var(--neon-blue)' }}>All Users</h3>
          <div className="filter-group">
            <button
              type="button"
              className={`filter-btn ${roleFilter === 'all' ? 'active' : ''}`}
              onClick={() => setRoleFilter('all')}
            >
              All
            </button>
            <button
              type="button"
              className={`filter-btn ${roleFilter === 'admin' ? 'active' : ''}`}
              onClick={() => setRoleFilter('admin')}
            >
              Admins
            </button>
            <button
              type="button"
              className={`filter-btn ${roleFilter === 'reception' ? 'active' : ''}`}
              onClick={() => setRoleFilter('reception')}
            >
              Reception
            </button>
            <button
              type="button"
              className={`filter-btn ${roleFilter === 'housekeeper' ? 'active' : ''}`}
              onClick={() => setRoleFilter('housekeeper')}
            >
              Housekeepers
            </button>
          </div>
        </div>

        {filteredStaff.length === 0 ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '60px 20px',
            background: 'var(--dark-bg)',
            borderRadius: '8px',
            border: '1px solid var(--border-color)'
          }}>
            <i className="fas fa-users" style={{ fontSize: '64px', color: 'var(--neon-blue)', opacity: 0.3, marginBottom: '20px' }} />
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '10px' }}>No Users Found</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>
              {roleFilter === 'all' 
                ? 'Get started by adding your first user to the system.'
                : `No ${roleFilter} users found. Try a different filter or add new users.`}
            </p>
            <button 
              className="btn-primary" 
              type="button" 
              onClick={() => setShowAddStaff(true)}
            >
              <i className="fas fa-plus" /> Add First User
            </button>
          </div>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Username</th>
                  <th>Role</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStaff.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong style={{ color: 'white' }}>{s.name}</strong>
                    </td>
                    <td>{s.username || s.email?.split('@')[0]}</td>
                    <td>
                      <span className={`badge badge-${s.role === 'admin' ? 'danger' : 'info'}`}>
                        {s.role.toUpperCase()}
                      </span>
                    </td>
                    <td>{s.email}</td>
                    <td>
                      <span className="badge badge-success">Active</span>
                    </td>
                    <td>
                      <button
                        className="action-btn delete"
                        type="button"
                        onClick={() => setStaff((prev) => prev.filter((item) => item.id !== s.id))}
                      >
                        <i className="fas fa-trash-can" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

export default AdminStaffPage

