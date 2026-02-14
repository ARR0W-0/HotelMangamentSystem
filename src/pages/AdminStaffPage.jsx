import { useEffect, useMemo, useState } from 'react'
import { staffApi } from '../api/staff.js'
import { attendanceApi } from '../api/attendance.js'

const TODAY = new Date().toISOString().slice(0, 10)

function AdminStaffPage() {
  const [staff, setStaff] = useState([])
  const [attendance, setAttendance] = useState([])
  const [loading, setLoading] = useState(true)
  const [roleFilter, setRoleFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ fullName: '', role: 'Housekeeper', email: '', phone: '', username: '', password: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      // Load staff data
      const staffList = await staffApi.getStaff()
      console.log('Staff data received:', staffList)
      setStaff(Array.isArray(staffList) ? staffList : [])
      
      // Try to load attendance data (may not exist yet)
      try {
        const attList = await attendanceApi.getAttendance({ date: TODAY })
        setAttendance(Array.isArray(attList) ? attList : [])
      } catch (attErr) {
        console.warn('Attendance API not available yet:', attErr)
        setAttendance([])
      }
    } catch (e) {
      console.error('Error loading staff:', e)
      setError(e?.message ?? 'Failed to load')
      setStaff([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const onDutyIds = useMemo(() => {
    return new Set(attendance.filter((a) => !a.clockOut).map((a) => a.staffId))
  }, [attendance])

  const filteredStaff = useMemo(() => {
    return staff.filter((s) => {
      const matchesRole = roleFilter === 'all' || s.role === roleFilter
      const searchLower = search.toLowerCase().trim()
      const matchesSearch =
        !searchLower ||
        (s.fullName && s.fullName.toLowerCase().includes(searchLower)) ||
        (s.email && s.email.toLowerCase().includes(searchLower)) ||
        (s.role && s.role.toLowerCase().includes(searchLower)) ||
        (s.username && s.username.toLowerCase().includes(searchLower))
      return matchesRole && matchesSearch
    })
  }, [staff, roleFilter, search])

  const totalStaff = staff.length
  const receptionCount = staff.filter((s) => s.role === 'Receptionist').length
  const housekeeperCount = staff.filter((s) => s.role === 'Housekeeper').length

  const openAdd = () => {
    setEditingId(null)
    setForm({ fullName: '', role: 'Housekeeper', email: '', phone: '', username: '', password: '' })
    setError('')
    setModalOpen(true)
  }

  const openEdit = (s) => {
    setEditingId(s.id)
    setForm({
      fullName: s.fullName ?? '',
      role: s.role ?? 'Housekeeper',
      email: s.email ?? '',
      phone: s.phone ?? '',
      username: s.username ?? '',
      password: '',
    })
    setError('')
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.fullName?.trim() || !form.role || !form.email?.trim() || !form.username?.trim()) {
      setError('Name, role, email and username are required.')
      return
    }
    if (!editingId && !form.password?.trim()) {
      setError('Password is required for new staff.')
      return
    }
    setSaving(true)
    try {
      if (editingId) {
        const payload = { fullName: form.fullName, role: form.role, email: form.email, phone: form.phone || '', username: form.username }
        if (form.password?.trim()) payload.password = form.password
        await staffApi.updateStaff(editingId, payload)
      } else {
        await staffApi.createStaff({
          fullName: form.fullName,
          role: form.role,
          email: form.email,
          phone: form.phone || '',
          username: form.username,
          password: form.password || 'password123',
        })
      }
      setModalOpen(false)
      load()
    } catch (e) {
      setError(e?.message ?? 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this staff member?')) return
    try {
      await staffApi.deleteStaff(id)
      load()
    } catch (e) {
      alert(e?.message ?? 'Delete failed')
    }
  }

  return (
    <>
      <div className="header">
        <div className="header-left">
          <h1>Staff Management</h1>
          <p>Manage your hotel staff members</p>
        </div>
        <div className="header-right">
          <div className="search-wrapper">
            <i className="fas fa-search" />
            <input
              type="text"
              placeholder="Search staff by name, email, role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="btn-primary" type="button" onClick={openAdd}>
            <i className="fas fa-plus" /> Add Staff
          </button>
        </div>
      </div>

      {error && !modalOpen && <p style={{ color: 'var(--neon-red)', marginBottom: 10 }}>{error}</p>}

      <div className="stats-grid">
        <div className="stat-card">
          <h3>{loading ? '…' : totalStaff}</h3>
          <p>Total Staff</p>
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ color: 'var(--neon-blue)' }}>All Staff Members</h3>
          <div className="filter-group">
            <button type="button" className={`filter-btn ${roleFilter === 'all' ? 'active' : ''}`} onClick={() => setRoleFilter('all')}>All</button>
            <button type="button" className={`filter-btn ${roleFilter === 'Receptionist' ? 'active' : ''}`} onClick={() => setRoleFilter('Receptionist')}>Receptionists</button>
            <button type="button" className={`filter-btn ${roleFilter === 'Housekeeper' ? 'active' : ''}`} onClick={() => setRoleFilter('Housekeeper')}>Housekeepers</button>
          </div>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Role</th>
                <th>Email</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5}>Loading…</td></tr>
              ) : (
                filteredStaff.map((s) => (
                  <tr key={s.id}>
                    <td><strong style={{ color: 'white' }}>{s.fullName}</strong></td>
                    <td><span className="badge badge-info">{String(s.role).toUpperCase()}</span></td>
                    <td>{s.email}</td>
                    <td>
                      <span className={`badge ${onDutyIds.has(s.id) ? 'badge-success' : 'badge-secondary'}`}>
                        {onDutyIds.has(s.id) ? 'On Duty' : 'Off Duty'}
                      </span>
                    </td>
                    <td>
                      <button className="action-btn" type="button" onClick={() => openEdit(s)} title="Edit">
                        <i className="fas fa-pen" />
                      </button>
                      <button className="action-btn delete" type="button" onClick={() => handleDelete(s.id)} title="Delete" aria-label="Delete">
                        <i className="fas fa-times" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="modal-overlay" onClick={() => !saving && setModalOpen(false)}>
          <div className="modal-content card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <div className="card-header">
              <h3>{editingId ? 'Edit Staff' : 'Add New Staff'}</h3>
              <button type="button" className="modal-close" onClick={() => !saving && setModalOpen(false)} aria-label="Close">&times;</button>
            </div>
            <form onSubmit={handleSave} className="card-body">
              {error && <p style={{ color: 'var(--neon-red)', marginBottom: 10 }}>{error}</p>}
              <div className="form-group">
                <label>Name</label>
                <input value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label>Role</label>
                <select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
                  <option value="Housekeeper">Housekeeper</option>
                  <option value="Receptionist">Receptionist</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Username</label>
                <input value={form.username} onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))} required disabled={!!editingId} />
              </div>
              <div className="form-group">
                <label>Password {editingId && '(leave blank to keep current)'}</label>
                <input type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} placeholder={editingId ? '••••••••' : ''} />
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
                <button type="button" onClick={() => !saving && setModalOpen(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

export default AdminStaffPage
