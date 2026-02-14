import { useEffect, useMemo, useState } from 'react'
import { guestsApi } from '../api/guests.js'
import { bookingsApi } from '../api/bookings.js'

function AdminGuestsPage() {
  const [guests, setGuests] = useState([])
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [viewId, setViewId] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)
  const emptyCreateForm = useMemo(
    () => ({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      nationality: '',
      identificationType: '',
      identificationNumber: '',
      passportNumber: '',
    }),
    []
  )
  const [createForm, setCreateForm] = useState(() => ({ ...emptyCreateForm }))

  const load = async () => {
    setLoading(true)
    try {
      const [gList, bList] = await Promise.all([guestsApi.getGuests(), bookingsApi.getBookings()])
      setGuests(Array.isArray(gList) ? gList : [])
      setBookings(Array.isArray(bList) ? bList : [])
    } catch (_) {}
    finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const openCreateModal = () => {
    setCreateError('')
    setCreateForm(() => ({ ...emptyCreateForm }))
    setCreateOpen(true)
  }

  const closeCreateModal = () => {
    if (!creating) {
      setCreateOpen(false)
    }
  }

  const handleCreateChange = (field) => (event) => {
    const value = event.target.value
    setCreateForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleCreateGuest = async (event) => {
    event.preventDefault()
    const firstName = createForm.firstName.trim()
    const lastName = createForm.lastName.trim()
    const email = createForm.email.trim()

    if (!firstName || !lastName || !email) {
      setCreateError('First name, last name, and email are required.')
      return
    }

    const payload = {
      firstName,
      lastName,
      email,
      phone: createForm.phone.trim(),
      nationality: createForm.nationality.trim(),
      identificationType: createForm.identificationType.trim(),
      identificationNumber: createForm.identificationNumber.trim(),
      passportNumber: createForm.passportNumber.trim(),
    }

    setCreating(true)
    setCreateError('')
    try {
      await guestsApi.createGuest(payload)
      setCreateOpen(false)
      setCreateForm(() => ({ ...emptyCreateForm }))
      await load()
    } catch (error) {
      console.error('Failed to add guest', error)
      setCreateError(error?.message ?? 'Unable to add guest')
    } finally {
      setCreating(false)
    }
  }

  const currentGuestsCount = useMemo(
    () => bookings.filter((b) => b.status === 'checked-in').length,
    [bookings]
  )
  const returningGuestsCount = useMemo(
    () => guests.filter((g) => (g.visits ?? 0) > 1).length,
    [guests]
  )
  const filteredGuests = useMemo(() => {
    const term = search.toLowerCase()
    if (!term) return guests
    return guests.filter(
      (g) =>
        g.name?.toLowerCase().includes(term) ||
        g.email?.toLowerCase().includes(term) ||
        g.phone?.includes(term)
    )
  }, [guests, search])

  const viewingGuest = viewId ? guests.find((g) => g.id === viewId) : null
  const guestBookings = viewingGuest ? bookings.filter((b) => b.guestId === viewingGuest.id) : []

  return (
    <>
      <header className="header">
        <div className="header-left">
          <h1>Guest Directory</h1>
          <p>Manage and view permanent guest records</p>
        </div>
        <div className="header-right">
          <div className="search-wrapper">
            <i className="fas fa-search" />
            <input
              type="text"
              placeholder="Search by name, email or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            className="btn-primary"
            type="button"
            onClick={openCreateModal}
            style={{ marginLeft: 12 }}
          >
            + Add Guest
          </button>
        </div>
      </header>

      <div className="stats-grid" style={{ marginBottom: 30 }}>
        <div className="stat-card">
          <h3>{loading ? '…' : guests.length}</h3>
          <p>Lifetime Guests</p>
        </div>
        <div className="stat-card">
          <h3>{currentGuestsCount}</h3>
          <p>Active Stays</p>
        </div>
        <div className="stat-card">
          <h3>{returningGuestsCount}</h3>
          <p>Returning Loyalists</p>
        </div>
      </div>

      <div className="table-container" style={{ background: 'var(--card-glass)', padding: 25, borderRadius: 20, border: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ marginBottom: 20 }}>
          <h3 style={{ color: 'var(--neon-blue)', marginBottom: 5 }}>Guest List</h3>
          <p style={{ fontSize: 12, color: 'var(--text-dim)' }}>Detailed records of all visitors</p>
        </div>
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Contact Info</th>
                <th>Nationality</th>
                <th>Visits</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5}>Loading…</td></tr>
              ) : (
                filteredGuests.map((g) => (
                  <tr key={g.id}>
                    <td><strong>{g.name}</strong></td>
                    <td>
                      {g.email}
                      <br />
                      <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>{g.phone}</span>
                    </td>
                    <td>{g.nationality ?? '—'}</td>
                    <td>{g.visits ?? 0}</td>
                    <td>
                      <button className="action-btn" type="button" onClick={() => setViewId(g.id)} title="View">
                        <i className="fas fa-eye" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {createOpen && (
        <div className="modal-overlay" onClick={closeCreateModal}>
          <div
            className="modal-content card"
            onClick={(event) => event.stopPropagation()}
            style={{ maxWidth: 640 }}
          >
            <div className="card-header">
              <h3>New Guest</h3>
              <button type="button" className="modal-close" onClick={closeCreateModal}>
                &times;
              </button>
            </div>
            <form
              className="card-body"
              onSubmit={handleCreateGuest}
              style={{ display: 'grid', gap: 18 }}
            >
              {createError && (
                <p style={{ color: 'var(--accent-pink)', fontSize: 13 }}>{createError}</p>
              )}
              <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>First Name</label>
                  <input
                    type="text"
                    value={createForm.firstName}
                    onChange={handleCreateChange('firstName')}
                    placeholder="e.g. Maria"
                    style={{
                      width: '100%',
                      padding: 10,
                      borderRadius: 10,
                      border: '1px solid var(--border-input)',
                      background: 'var(--surface-input)',
                      color: 'var(--text-white)',
                    }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Last Name</label>
                  <input
                    type="text"
                    value={createForm.lastName}
                    onChange={handleCreateChange('lastName')}
                    placeholder="e.g. Ahmed"
                    style={{
                      width: '100%',
                      padding: 10,
                      borderRadius: 10,
                      border: '1px solid var(--border-input)',
                      background: 'var(--surface-input)',
                      color: 'var(--text-white)',
                    }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Email</label>
                  <input
                    type="email"
                    value={createForm.email}
                    onChange={handleCreateChange('email')}
                    placeholder="guest@email.com"
                    style={{
                      width: '100%',
                      padding: 10,
                      borderRadius: 10,
                      border: '1px solid var(--border-input)',
                      background: 'var(--surface-input)',
                      color: 'var(--text-white)',
                    }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Phone</label>
                  <input
                    type="tel"
                    value={createForm.phone}
                    onChange={handleCreateChange('phone')}
                    placeholder="Country code + number"
                    style={{
                      width: '100%',
                      padding: 10,
                      borderRadius: 10,
                      border: '1px solid var(--border-input)',
                      background: 'var(--surface-input)',
                      color: 'var(--text-white)',
                    }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Nationality</label>
                  <input
                    type="text"
                    value={createForm.nationality}
                    onChange={handleCreateChange('nationality')}
                    placeholder="e.g. Jordanian"
                    style={{
                      width: '100%',
                      padding: 10,
                      borderRadius: 10,
                      border: '1px solid var(--border-input)',
                      background: 'var(--surface-input)',
                      color: 'var(--text-white)',
                    }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>ID Type</label>
                  <select
                    value={createForm.identificationType}
                    onChange={handleCreateChange('identificationType')}
                    style={{
                      width: '100%',
                      padding: 10,
                      borderRadius: 10,
                      border: '1px solid var(--border-input)',
                      background: 'var(--surface-input)',
                      color: 'var(--text-white)',
                    }}
                  >
                    <option value="">— Select —</option>
                    <option value="National ID">National ID</option>
                    <option value="Passport">Passport</option>
                    <option value="Driver's License">Driver's License</option>
                    <option value="Residence Permit">Residence Permit</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>ID Number</label>
                  <input
                    type="text"
                    value={createForm.identificationNumber}
                    onChange={handleCreateChange('identificationNumber')}
                    placeholder="Identification number"
                    style={{
                      width: '100%',
                      padding: 10,
                      borderRadius: 10,
                      border: '1px solid var(--border-input)',
                      background: 'var(--surface-input)',
                      color: 'var(--text-white)',
                    }}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Passport Number</label>
                  <input
                    type="text"
                    value={createForm.passportNumber}
                    onChange={handleCreateChange('passportNumber')}
                    placeholder="If applicable"
                    style={{
                      width: '100%',
                      padding: 10,
                      borderRadius: 10,
                      border: '1px solid var(--border-input)',
                      background: 'var(--surface-input)',
                      color: 'var(--text-white)',
                    }}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn-primary" type="submit" disabled={creating} style={{ flex: 1 }}>
                  {creating ? 'Saving…' : 'Save Guest'}
                </button>
                <button type="button" onClick={closeCreateModal} disabled={creating} style={{ flex: 1 }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewId && viewingGuest && (
        <div className="modal-overlay" onClick={() => setViewId(null)}>
          <div className="modal-content card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <div className="card-header">
              <h3>{viewingGuest.name}</h3>
              <button type="button" className="modal-close" onClick={() => setViewId(null)}>&times;</button>
            </div>
            <div className="card-body" style={{ display: 'grid', gap: 12 }}>
              <div><strong>Email:</strong> {viewingGuest.email}</div>
              <div><strong>Phone:</strong> {viewingGuest.phone}</div>
              <div><strong>ID Type:</strong> {viewingGuest.idType ?? '—'}</div>
              <div><strong>ID Number:</strong> {viewingGuest.idNumber ?? '—'}</div>
              <div><strong>Nationality:</strong> {viewingGuest.nationality ?? '—'}</div>
              <div><strong>Total Visits:</strong> {viewingGuest.visits ?? 0}</div>
              <div><strong>Total Bookings:</strong> {guestBookings.length}</div>
              <button type="button" className="btn-primary" style={{ marginTop: 10 }} onClick={() => setViewId(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default AdminGuestsPage
