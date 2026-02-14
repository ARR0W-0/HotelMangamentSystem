import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { bookingsApi } from '../api/bookings.js'
import { guestsApi } from '../api/guests.js'
import { roomsApi } from '../api/rooms.js'
import { getStatusBadge } from '../utils/adminHelpers.js'
import {
  normalizeBooking,
  normalizeGuest,
  normalizeRoom,
} from '../utils/dataNormalizers.js'

function ReceptionManagePage() {
  const [bookings, setBookings] = useState([])
  const [guests, setGuests] = useState([])
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [viewId, setViewId] = useState(null)
  const [cancellingId, setCancellingId] = useState(null)
  const [cancelTargetId, setCancelTargetId] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const [bList, gList, rList] = await Promise.all([
        bookingsApi.getBookings(),
        guestsApi.getGuests(),
        roomsApi.getRooms(),
      ])
      setBookings((Array.isArray(bList) ? bList : []).map(normalizeBooking))
      setGuests((Array.isArray(gList) ? gList : []).map(normalizeGuest))
      setRooms((Array.isArray(rList) ? rList : []).map(normalizeRoom))
    } catch (_) {}
    finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const getGuest = (id) => guests.find((g) => String(g.id) === String(id))
  const getRoom = (id) => rooms.find((r) => String(r.id) === String(id))

  const formatDate = (value) => {
    if (!value) return '—'
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return value
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return bookings.filter((b) => {
      const guest = getGuest(b.guestId)
      const normalizedStatus = (b.status ?? '').toLowerCase()
      const matchStatus = statusFilter === 'all' || normalizedStatus === statusFilter
      const matchSearch =
        !query ||
        String(b.id).toLowerCase().includes(query) ||
        guest?.name?.toLowerCase().includes(query)
      return matchStatus && matchSearch
    })
  }, [bookings, guests, statusFilter, search])

  const statusStats = useMemo(() => {
    return bookings.reduce(
      (acc, booking) => {
        const key = (booking.status ?? 'other').toLowerCase()
        acc[key] = (acc[key] ?? 0) + 1
        acc.all += 1
        return acc
      },
      { all: 0 }
    )
  }, [bookings])

  const viewing = viewId ? bookings.find((b) => b.id === viewId) : null
  const viewingGuest = viewing ? getGuest(viewing.guestId) : null
  const viewingRoom = viewing ? getRoom(viewing.roomId) : null
  const cancelTarget = cancelTargetId ? bookings.find((b) => b.id === cancelTargetId) : null
  const cancelGuest = cancelTarget ? getGuest(cancelTarget.guestId) : null
  const cancelRoom = cancelTarget ? getRoom(cancelTarget.roomId) : null

  const openCancelModal = (bookingId) => {
    const target = bookings.find((b) => b.id === bookingId)
    if (!target || target.status !== 'confirmed') return
    setCancelTargetId(bookingId)
  }

  const closeCancelModal = () => {
    if (cancellingId) return
    setCancelTargetId(null)
  }

  const handleCancel = async (bookingId) => {
    const target = bookings.find((b) => b.id === bookingId)
    if (!target || target.status !== 'confirmed') return
    setCancellingId(bookingId)
    try {
      const updated = await bookingsApi.cancelBooking(bookingId)
      const normalized = normalizeBooking(updated?.data ?? updated ?? target)
      setBookings((prev) =>
        prev.map((booking) =>
          booking.id === normalized.id ? { ...booking, status: normalized.status } : booking
        )
      )
      if (viewId === bookingId) {
        setViewId(null)
      }
      if (cancelTargetId === bookingId) {
        setCancelTargetId(null)
      }
    } catch (_) {}
    finally {
      setCancellingId(null)
    }
  }

  return (
    <>
      <div className="header">
        <div className="header-left">
          <h1>Manage Bookings</h1>
          <p>View and manage all bookings</p>
        </div>
        <div className="header-right">
          <Link to="/reception/bookings" className="btn-primary" style={{ padding: '10px 20px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <i className="fas fa-plus" /> New Booking
          </Link>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="search-wrapper" style={{ marginBottom: 15 }}>
            <i className="fas fa-search" />
            <input
              type="text"
              placeholder="Search by guest name or booking ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="filter-group">
            {['all', 'confirmed', 'checked-in', 'checked-out', 'cancelled'].map((s) => (
              <button
                key={s}
                type="button"
                className={`filter-btn ${statusFilter === s ? 'active' : ''}`}
                onClick={() => setStatusFilter(s)}
              >
                <span>{s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1).replace('-', ' ')}</span>
                <small style={{ opacity: 0.7 }}>({statusStats[s] ?? 0})</small>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Bookings</h3>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Guest</th>
                  <th>Room</th>
                  <th>Check-In</th>
                  <th>Check-Out</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8}>Loading…</td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={8}>No bookings match your filters.</td></tr>
                ) : (
                  filtered.map((b) => {
                    const guest = getGuest(b.guestId)
                    const room = getRoom(b.roomId)
                    return (
                      <tr key={b.id}>
                        <td>{b.id}</td>
                        <td>{guest?.name ?? '—'}</td>
                        <td>{room?.number ?? b.roomId}</td>
                        <td>{formatDate(b.checkIn)}</td>
                        <td>{formatDate(b.checkOut)}</td>
                        <td>${Number(b.totalAmount ?? 0).toFixed(0)}</td>
                        <td><span className={`badge badge-${getStatusBadge(b.status)}`}>{b.status}</span></td>
                        <td style={{ display: 'flex', gap: 6 }}>
                          <button className="action-btn" type="button" onClick={() => setViewId(b.id)} title="View">
                            <i className="fas fa-eye" />
                          </button>
                          {b.status === 'confirmed' && (
                            <button
                              className="action-btn"
                              type="button"
                              title="Cancel booking"
                              onClick={() => openCancelModal(b.id)}
                              disabled={cancellingId === b.id}
                              style={{ color: 'var(--neon-red)' }}
                            >
                              {cancellingId === b.id ? <i className="fas fa-spinner fa-spin" /> : <i className="fas fa-times" />}
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {viewId && viewing && (
        <div className="modal-overlay" onClick={() => setViewId(null)}>
          <div className="modal-content card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <div className="card-header">
              <h3>Booking #{viewing.id}</h3>
              <button type="button" className="modal-close" onClick={() => setViewId(null)}>&times;</button>
            </div>
            <div className="card-body" style={{ display: 'grid', gap: 12 }}>
              <div><strong>Guest:</strong> {viewingGuest?.name ?? '—'}</div>
              <div><strong>Room:</strong> {viewingRoom?.number ?? '—'}</div>
              <div><strong>Check-in:</strong> {viewing.checkIn}</div>
              <div><strong>Check-out:</strong> {viewing.checkOut}</div>
              <div><strong>Total:</strong> ${viewing.totalAmount}</div>
              <div><strong>Paid:</strong> ${viewing.paidAmount ?? 0}</div>
              <div><strong>Status:</strong> <span className={`badge badge-${getStatusBadge(viewing.status)}`}>{viewing.status}</span></div>
              {viewing.specialRequests && <div><strong>Requests:</strong> {viewing.specialRequests}</div>}
              <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn-primary" onClick={() => setViewId(null)}>Close</button>
                {viewing.status === 'confirmed' && (
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ background: 'var(--neon-red)' }}
                    onClick={() => openCancelModal(viewing.id)}
                    disabled={cancellingId === viewing.id}
                  >
                    {cancellingId === viewing.id ? 'Cancelling…' : 'Cancel Booking'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {cancelTarget && (
        <div
          className="modal-overlay"
          onClick={() => {
            if (!cancellingId) {
              closeCancelModal()
            }
          }}
        >
          <div
            className="modal-content card"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 420 }}
          >
            <div className="card-header">
              <h3>Cancel Booking</h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => {
                  if (!cancellingId) {
                    closeCancelModal()
                  }
                }}
                aria-label="Close"
              >
                &times;
              </button>
            </div>
            <div className="card-body" style={{ display: 'grid', gap: 12 }}>
              <p style={{ marginBottom: 0 }}>
                Are you sure you want to cancel reservation #{cancelTarget.id}? This action cannot be undone and the room will return to the available pool.
              </p>
              <div style={{ fontSize: 14, lineHeight: 1.5 }}>
                <div><strong>Guest:</strong> {cancelGuest?.name ?? '—'}</div>
                <div><strong>Room:</strong> {cancelRoom?.number ?? cancelTarget.roomId}</div>
                <div><strong>Stay:</strong> {formatDate(cancelTarget.checkIn)} → {formatDate(cancelTarget.checkOut)}</div>
                <div><strong>Amount:</strong> ${Number(cancelTarget.totalAmount ?? 0).toFixed(0)}</div>
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={closeCancelModal}
                  disabled={Boolean(cancellingId)}
                  style={{ flex: 1 }}
                >
                  Keep Booking
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ flex: 1, background: 'var(--neon-red)' }}
                  onClick={() => handleCancel(cancelTarget.id)}
                  disabled={cancellingId === cancelTarget.id}
                >
                  {cancellingId === cancelTarget.id ? 'Cancelling…' : 'Confirm Cancel'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default ReceptionManagePage
