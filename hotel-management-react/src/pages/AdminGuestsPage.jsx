import { useEffect, useMemo, useState } from 'react'
import { guests as guestsFallback, bookings as bookingsFallback } from '../data/hotelData.js'
import { bookingsApi, guestsApi } from '../api/index.js'

function AdminGuestsPage() {
  const useApi = Boolean(import.meta.env.VITE_API_URL?.trim())
  const [guests, setGuests] = useState(() => (useApi ? [] : guestsFallback))
  const [bookings, setBookings] = useState(() => (useApi ? [] : bookingsFallback))
  const [loading, setLoading] = useState(useApi)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!useApi) return
    let active = true
    queueMicrotask(() => {
      if (!active) return
      setLoading(true)
      setError('')

      Promise.all([guestsApi.getGuests(), bookingsApi.getBookings()])
        .then(([guestsData, bookingsData]) => {
          if (!active) return
          setGuests(guestsData)
          setBookings(bookingsData)
        })
        .catch((err) => {
          if (!active) return
          setError(err?.message ?? 'Failed to load guests')
        })
        .finally(() => {
          if (!active) return
          setLoading(false)
        })
    })

    return () => {
      active = false
    }
  }, [useApi])

  const visitsByGuest = useMemo(() => {
    const counts = new Map()
    bookings.forEach((b) => {
      const current = counts.get(b.guestId) ?? 0
      counts.set(b.guestId, current + 1)
    })
    return counts
  }, [bookings])

  const getGuestName = (guest) => {
    if (!guest) return 'Unknown'
    if (guest.name) return guest.name
    if (guest.firstName || guest.lastName) {
      return `${guest.firstName ?? ''} ${guest.lastName ?? ''}`.trim()
    }
    return guest.email || 'Unknown'
  }

  const currentGuestsCount = useMemo(
    () => bookings.filter((b) => b.status === 'checked-in').length,
    [bookings],
  )

  const returningGuestsCount = useMemo(
    () => guests.filter((g) => (g.visits ?? visitsByGuest.get(g.id) ?? 0) > 1).length,
    [guests, visitsByGuest],
  )

  const filteredGuests = useMemo(() => {
    return guests.filter((g) => {
      const term = search.toLowerCase()
      if (!term) return true
      const name = getGuestName(g).toLowerCase()
      const email = (g.email ?? '').toLowerCase()
      const phone = (g.phone ?? '').toLowerCase()
      return name.includes(term) || email.includes(term) || phone.includes(term)
    })
  }, [search])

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
        </div>
      </header>

      {loading && <p>Loading guests...</p>}
      {error && !loading && <p style={{ color: 'var(--accent-pink)' }}>{error}</p>}

      <div className="stats-grid" style={{ marginBottom: 30 }}>
        <div className="stat-card">
          <h3>{guests.length}</h3>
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

      <div
        className="table-container"
        style={{
          background: 'var(--card-glass)',
          padding: 25,
          borderRadius: 20,
          border: '1px solid rgba(255,255,255,0.05)',
        }}
      >
        <div style={{ marginBottom: 20 }}>
          <h3 style={{ color: 'var(--neon-blue)', marginBottom: 5 }}>Guest List</h3>
          <p style={{ fontSize: 12, color: 'var(--text-dim)' }}>
            Detailed records of all visitors
          </p>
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
              {filteredGuests.map((g) => {
                const guestName = getGuestName(g)
                return (
                  <tr key={g.id}>
                    <td>
                      <strong>{guestName}</strong>
                    </td>
                    <td>
                      {g.email}
                      <br />
                      <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>{g.phone}</span>
                    </td>
                    <td>{g.nationality || 'N/A'}</td>
                    <td>{g.visits ?? visitsByGuest.get(g.id) ?? 1}</td>
                    <td>
                      <button className="action-btn" type="button">
                        <i className="fas fa-eye" />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

export default AdminGuestsPage

