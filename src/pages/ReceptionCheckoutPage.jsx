import { useEffect, useMemo, useState } from 'react'
import { bookingsApi } from '../api/bookings.js'
import { guestsApi } from '../api/guests.js'
import { roomsApi } from '../api/rooms.js'
import {
  normalizeBooking,
  normalizeGuest,
  normalizeRoom,
} from '../utils/dataNormalizers.js'

function toDateKey(value) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const TODAY = toDateKey(new Date())

function ReceptionCheckoutPage() {
  const [bookings, setBookings] = useState([])
  const [guests, setGuests] = useState([])
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [processingId, setProcessingId] = useState(null)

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

  const pendingCheckouts = useMemo(() => {
    const query = search.trim().toLowerCase()
    return bookings.filter((b) => {
      const normalizedStatus = (b.status ?? '').toLowerCase()
      if (normalizedStatus !== 'checked-in') return false

      if (!query) return true

      const guest = getGuest(b.guestId)
      const room = getRoom(b.roomId)
      return (
        String(b.id).toLowerCase().includes(query) ||
        guest?.name?.toLowerCase().includes(query) ||
        room?.number?.toLowerCase().includes(query)
      )
    })
  }, [bookings, guests, rooms, search])

  const handleCheckOut = async (bookingId) => {
    const targetBooking = bookings.find((b) => String(b.id) === String(bookingId))
    const targetRoomId = targetBooking?.roomId
    setProcessingId(bookingId)

    const prevBookings = bookings
    const prevRooms = rooms

    setBookings((list) =>
      list.map((b) =>
        String(b.id) === String(bookingId) ? { ...b, status: 'checked-out' } : b,
      ),
    )

    if (targetRoomId) {
      // Optimistically mark the room as needing cleaning.
      setRooms((list) =>
        list.map((room) =>
          String(room.id) === String(targetRoomId)
            ? { ...room, status: 'cleaning' }
            : room,
        ),
      )
    }

    try {
      // This will update the reservation to CheckedOut on the backend.
      // ReservationService will then set the related room status to Cleaning.
      await bookingsApi.updateBookingStatus(bookingId, 'checked-out')
    } catch (_) {
      setBookings(prevBookings)
      setRooms(prevRooms)
    }
    finally {
      setProcessingId(null)
    }
  }

  return (
    <>
      <div className="header">
        <div className="header-left">
          <h1>Check-Out</h1>
          <p>Process guest check-outs</p>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="search-box">
            <input
              type="text"
              placeholder="Search by guest name or booking ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Pending Check-Outs</h3>
          <span className="badge badge-warning">{pendingCheckouts.length} pending</span>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Booking ID</th>
                  <th>Guest</th>
                  <th>Room</th>
                  <th>Check-Out Date</th>
                  <th>Due</th>
                  <th>Total</th>
                  <th>Paid</th>
                  <th>Balance</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={9}>Loading…</td></tr>
                ) : pendingCheckouts.length === 0 ? (
                  <tr><td colSpan={9}>No guests to check out</td></tr>
                ) : (
                  pendingCheckouts.map((b) => {
                    const guest = getGuest(b.guestId)
                    const room = getRoom(b.roomId)
                    const paid = Number(b.paidAmount ?? 0)
                    const total = Number(b.totalAmount ?? 0)
                    const balance = Math.max(0, total - paid)
                    const checkOutKey = toDateKey(b.checkOut)
                    const isEarly = checkOutKey ? checkOutKey > TODAY : false
                    return (
                      <tr key={b.id}>
                        <td title={b.id}>#{String(b.id).slice(0, 8)}</td>
                        <td>{guest?.name ?? '—'}</td>
                        <td>{room?.number ?? b.roomId}</td>
                        <td>{formatDate(b.checkOut)}</td>
                        <td>
                          <span className={`badge badge-${isEarly ? 'info' : 'success'}`}>
                            {isEarly ? 'Early' : 'Due today'}
                          </span>
                        </td>
                        <td>${total.toFixed(0)}</td>
                        <td>${paid.toFixed(0)}</td>
                        <td>${balance.toFixed(0)}</td>
                        <td>
                          <button
                            type="button"
                            className="btn-primary"
                            style={{ padding: '6px 12px', fontSize: 12, background: 'var(--neon-red)' }}
                            onClick={() => handleCheckOut(b.id)}
                            disabled={processingId === b.id}
                          >
                            {processingId === b.id ? '…' : 'Check Out'}
                          </button>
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
    </>
  )
}

export default ReceptionCheckoutPage
