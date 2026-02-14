import { useEffect, useMemo, useState } from 'react'
import { bookings as bookingsFallback, guests as guestsFallback, rooms as roomsFallback } from '../data/hotelData.js'
import { bookingsApi, guestsApi, roomsApi } from '../api/index.js'
import { getStatusBadge } from '../utils/adminHelpers.js'
import Modal from '../components/Modal.jsx'

function AdminBookingsPage() {
  const useApi = Boolean(import.meta.env.VITE_API_URL?.trim())
  const [bookings, setBookings] = useState(() => (useApi ? [] : bookingsFallback))
  const [guests, setGuests] = useState(() => (useApi ? [] : guestsFallback))
  const [rooms, setRooms] = useState(() => (useApi ? [] : roomsFallback))
  const [loading, setLoading] = useState(useApi)
  const [error, setError] = useState('')
  const [showNewBooking, setShowNewBooking] = useState(false)
  const [createError, setCreateError] = useState('')
  const [form, setForm] = useState({
    guestId: '',
    roomId: '',
    checkIn: '',
    checkOut: '',
    adults: '1',
    children: '0',
  })
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!useApi) return
    let active = true
    queueMicrotask(() => {
      if (!active) return
      setLoading(true)
      setError('')

      Promise.all([bookingsApi.getBookings(), guestsApi.getGuests(), roomsApi.getRooms()])
        .then(([bookingsData, guestsData, roomsData]) => {
          if (!active) return
          setBookings(bookingsData)
          setGuests(guestsData)
          setRooms(roomsData)
        })
        .catch((err) => {
          if (!active) return
          setError(err?.message ?? 'Failed to load bookings')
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

  const guestMap = useMemo(() => {
    return new Map(guests.map((g) => [g.id, g]))
  }, [guests])

  const roomMap = useMemo(() => {
    return new Map(rooms.map((r) => [r.id, r]))
  }, [rooms])

  const handleFormChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
  }

  const handleCreateBooking = async (e) => {
    e.preventDefault()
    setCreateError('')

    if (!form.guestId || !form.roomId || !form.checkIn || !form.checkOut) {
      setCreateError('Please complete all required fields.')
      return
    }

    const payload = {
      guestId: form.guestId,
      roomId: form.roomId,
      checkInDate: form.checkIn,
      checkOutDate: form.checkOut,
      adults: Number(form.adults || 1),
      children: Number(form.children || 0),
    }

    try {
      if (useApi) {
        const created = await bookingsApi.createBooking(payload)
        setBookings((prev) => [created, ...prev])
      } else {
        const nextId = Math.max(0, ...bookings.map((b) => b.id)) + 1
        setBookings((prev) => [
          {
            id: nextId,
            guestId: Number(form.guestId),
            roomId: Number(form.roomId),
            checkIn: form.checkIn,
            checkOut: form.checkOut,
            status: 'confirmed',
            adults: payload.adults,
            children: payload.children,
            totalAmount: 0,
            paidAmount: 0,
            specialRequests: '',
          },
          ...prev,
        ])
      }

      setForm({ guestId: '', roomId: '', checkIn: '', checkOut: '', adults: '1', children: '0' })
      setShowNewBooking(false)
    } catch (err) {
      setCreateError(err?.message ?? 'Failed to create reservation')
    }
  }

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const guest = guestMap.get(b.guestId)
      const matchesStatus = statusFilter === 'all' || b.status === statusFilter
      const matchesSearch =
        !search ||
        String(b.id).includes(search) ||
        guest?.name.toLowerCase().includes(search.toLowerCase())
      return matchesStatus && matchesSearch
    })
  }, [bookings, guestMap, search, statusFilter])

  const totalBookings = bookings.length
  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed').length

  const handleStatusChange = async (booking, nextStatus) => {
    try {
      if (useApi) {
        await bookingsApi.updateBookingStatus(booking.id, nextStatus)
      }

      setBookings((prev) =>
        prev.map((b) =>
          b.id === booking.id
            ? {
                ...b,
                status: nextStatus,
              }
            : b,
        ),
      )
    } catch (err) {
      // Basic UX: surface error for now in the main error banner
      setError(err?.message ?? 'Failed to update booking status')
    }
  }

  return (
    <>
      <header className="header">
        <div className="header-left">
          <h1>Bookings Management</h1>
          <p>Track, confirm, and manage guest reservations</p>
        </div>
        <div className="header-right">
          <div className="search-wrapper">
            <i className="fas fa-search" />
            <input
              type="text"
              placeholder="Search by name or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </header>

      {loading && <p>Loading bookings...</p>}
      {error && !loading && <p style={{ color: 'var(--accent-pink)' }}>{error}</p>}

      <div className="stats-grid" style={{ marginBottom: 30 }}>
        <div className="stat-card">
          <h3>{totalBookings}</h3>
          <p>Total Bookings</p>
        </div>
        <div className="stat-card">
          <h3>{confirmedBookings}</h3>
          <p>Confirmed</p>
        </div>
      </div>

      <div className="controls-container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className={`filter-btn ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              All Bookings
            </button>
            <button
              type="button"
              className={`filter-btn ${statusFilter === 'confirmed' ? 'active' : ''}`}
              onClick={() => setStatusFilter('confirmed')}
            >
              Confirmed
            </button>
            <button
              type="button"
              className={`filter-btn ${statusFilter === 'checked-in' ? 'active' : ''}`}
              onClick={() => setStatusFilter('checked-in')}
            >
              Checked-In
            </button>
          </div>
          <button className="btn-primary" type="button" onClick={() => setShowNewBooking(true)}>
            + New Reservation
          </button>
        </div>
      </div>

      <Modal isOpen={showNewBooking} onClose={() => setShowNewBooking(false)} title="New Reservation">
        <form onSubmit={handleCreateBooking} style={{ display: 'grid', gap: 15 }}>
          <div className="form-group">
            <label htmlFor="bookingGuest">Guest</label>
            <select id="bookingGuest" value={form.guestId} onChange={handleFormChange('guestId')}>
              <option value="">Select guest</option>
              {guests.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name || `${g.firstName} ${g.lastName}`.trim() || g.email}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="bookingRoom">Room</label>
            <select id="bookingRoom" value={form.roomId} onChange={handleFormChange('roomId')}>
              <option value="">Select room</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  Room {r.roomNumber || r.number}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="bookingCheckIn">Check-in Date</label>
            <input id="bookingCheckIn" type="date" value={form.checkIn} onChange={handleFormChange('checkIn')} />
          </div>
          <div className="form-group">
            <label htmlFor="bookingCheckOut">Check-out Date</label>
            <input id="bookingCheckOut" type="date" value={form.checkOut} onChange={handleFormChange('checkOut')} />
          </div>
          <div className="form-group">
            <label htmlFor="bookingAdults">Adults</label>
            <input id="bookingAdults" type="number" min="1" value={form.adults} onChange={handleFormChange('adults')} />
          </div>
          <div className="form-group">
            <label htmlFor="bookingChildren">Children</label>
            <input id="bookingChildren" type="number" min="0" value={form.children} onChange={handleFormChange('children')} />
          </div>
          {createError && <p style={{ color: 'var(--accent-pink)', margin: '10px 0' }}>{createError}</p>}
          <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
            <button className="btn-primary" type="submit" style={{ flex: 1 }}>
              Save Reservation
            </button>
            <button className="btn-primary" type="button" onClick={() => setShowNewBooking(false)} style={{ flex: 1 }}>
              Cancel
            </button>
          </div>
        </form>
      </Modal>

      <div
        className="table-container"
        style={{
          background: 'var(--card-glass)',
          padding: 20,
          borderRadius: 20,
          border: '1px solid rgba(255,255,255,0.05)',
          marginTop: 25,
        }}
      >
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Guest Details</th>
                <th>Room &amp; Floor</th>
                <th>Stay Duration</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.map((b) => {
                const guest = guestMap.get(b.guestId)
                const room = roomMap.get(b.roomId)
                const guestName = guest?.name || (guest?.firstName && guest?.lastName ? `${guest.firstName} ${guest.lastName}` : guest?.email || 'Unknown Guest')
                const roomNumber = room?.roomNumber || room?.number || 'N/A'
                return (
                  <tr key={b.id}>
                    <td>#{b.id}</td>
                    <td>
                      <strong>{guestName}</strong>
                      <br />
                      <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>{guest?.email}</span>
                    </td>
                    <td>
                      Room {roomNumber} (Floor {room?.floor})
                    </td>
                    <td>
                      {b.checkIn} - {b.checkOut}
                    </td>
                    <td>
                      <span className={`badge badge-${getStatusBadge(b.status)}`}>{b.status}</span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                        <button className="action-btn" type="button">
                          <i className="fas fa-eye" />
                        </button>
                        {b.status === 'confirmed' && (
                          <button
                            className="btn-primary"
                            type="button"
                            onClick={() => handleStatusChange(b, 'checked-in')}
                          >
                            Check in
                          </button>
                        )}
                        {b.status === 'checked-in' && (
                          <button
                            className="btn-primary"
                            type="button"
                            onClick={() => handleStatusChange(b, 'checked-out')}
                          >
                            Check out
                          </button>
                        )}
                      </div>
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

export default AdminBookingsPage

