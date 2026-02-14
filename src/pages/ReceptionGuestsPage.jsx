import { useCallback, useEffect, useMemo, useState } from 'react'
import { guestsApi } from '../api/guests.js'
import { bookingsApi } from '../api/bookings.js'
import { normalizeBooking } from '../utils/dataNormalizers.js'

const inputStyle = {
  width: '100%',
  padding: 10,
  borderRadius: 10,
  border: '1px solid var(--border-input)',
  background: 'var(--surface-input)',
  color: 'var(--text-white)',
}

function ReceptionGuestsPage() {
  const [guests, setGuests] = useState([])
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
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

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [gList, bList] = await Promise.all([
        guestsApi.getGuests(),
        bookingsApi.getBookings(),
      ])
      setGuests(Array.isArray(gList) ? gList : [])
      setBookings((Array.isArray(bList) ? bList : []).map(normalizeBooking))
    } catch (_) {}
    finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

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

  const filteredGuests = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return guests
    return guests.filter((g) => {
      const phone = (g.phone ?? '').toString().toLowerCase()
      return (
        g.name?.toLowerCase().includes(term) ||
        g.email?.toLowerCase().includes(term) ||
        phone.includes(term)
      )
    })
  }, [guests, search])

  const totalGuests = guests.length
  const returningGuests = guests.filter((g) => (g.visits ?? 0) > 1).length
  const activeStays = bookings.filter((b) => b.status === 'checked-in').length

  return (
    <>
      <div className="header">
        <div className="header-left">
          <h1>Guests</h1>
          <p>View, search, and add guest profiles</p>
        </div>
        <div className="header-right" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="search-wrapper">
            <i className="fas fa-search" />
            <input
              type="text"
              placeholder="Search by name, email, phone..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <button
            type="button"
            className="btn-primary"
            onClick={openCreateModal}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
          >
            <i className="fas fa-user-plus" /> Add Guest
          </button>
        </div>
      </div>

      <div className="stats-grid" style={{ marginBottom: 25 }}>
        <div className="stat-card">
          <h3>{loading ? '…' : totalGuests}</h3>
          <p>Guests on record</p>
        </div>
        <div className="stat-card">
          <h3>{loading ? '…' : activeStays}</h3>
          <p>Active stays</p>
        </div>
        <div className="stat-card">
          <h3>{loading ? '…' : returningGuests}</h3>
          <p>Returning guests</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Guest List</h3>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>ID Type</th>
                  <th>ID Number</th>
                  <th>Nationality</th>
                  <th>Visits</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7}>Loading…</td></tr>
                ) : filteredGuests.length === 0 ? (
                  <tr><td colSpan={7}>No guests match your search.</td></tr>
                ) : (
                  filteredGuests.map((guest) => (
                    <tr key={guest.id}>
                      <td>{guest.name}</td>
                      <td>{guest.email || '—'}</td>
                      <td>{guest.phone || '—'}</td>
                      <td>{guest.idType || '—'}</td>
                      <td>{guest.idNumber || '—'}</td>
                      <td>{guest.nationality || '—'}</td>
                      <td>{guest.visits ?? 0}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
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
              <button type="button" className="modal-close" onClick={closeCreateModal}>&times;</button>
            </div>
            <form
              className="card-body"
              onSubmit={handleCreateGuest}
              style={{ display: 'grid', gap: 18 }}
            >
              {createError && <p style={{ color: 'var(--accent-pink)', fontSize: 13 }}>{createError}</p>}
              <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>First Name</label>
                  <input type="text" value={createForm.firstName} onChange={handleCreateChange('firstName')} placeholder="e.g. Maria" style={inputStyle} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Last Name</label>
                  <input type="text" value={createForm.lastName} onChange={handleCreateChange('lastName')} placeholder="e.g. Ahmed" style={inputStyle} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Email</label>
                  <input type="email" value={createForm.email} onChange={handleCreateChange('email')} placeholder="guest@email.com" style={inputStyle} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Phone</label>
                  <input type="tel" value={createForm.phone} onChange={handleCreateChange('phone')} placeholder="Country code + number" style={inputStyle} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Nationality</label>
                  <input type="text" value={createForm.nationality} onChange={handleCreateChange('nationality')} placeholder="e.g. Jordanian" style={inputStyle} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>ID Type</label>
                  <select value={createForm.identificationType} onChange={handleCreateChange('identificationType')} style={inputStyle}>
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
                  <input type="text" value={createForm.identificationNumber} onChange={handleCreateChange('identificationNumber')} placeholder="Identification number" style={inputStyle} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>Passport Number</label>
                  <input type="text" value={createForm.passportNumber} onChange={handleCreateChange('passportNumber')} placeholder="If applicable" style={inputStyle} />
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
    </>
  )
}

export default ReceptionGuestsPage
