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

function ReceptionCheckinPage() {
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

  const countNights = (checkIn, checkOut) => {
    if (!checkIn || !checkOut) return '—'
    const start = new Date(checkIn)
    const end = new Date(checkOut)
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '—'
    return Math.max(1, Math.ceil((end - start) / 86400000))
  }

  const pendingCheckins = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    return bookings.filter((b) => {
      const normalizedStatus = (b.status ?? '').toLowerCase()
      if (normalizedStatus !== 'confirmed') return false

      const checkInDateKey = toDateKey(b.checkIn)
      if (checkInDateKey && checkInDateKey > TODAY) return false

      if (!normalizedSearch) return true

      const guest = getGuest(b.guestId)
      const guestName = guest?.name?.toLowerCase() ?? ''
      const guestPhone = guest?.phone?.toLowerCase() ?? ''
      return (
        String(b.id).toLowerCase().includes(normalizedSearch) ||
        guestName.includes(normalizedSearch) ||
        guestPhone.includes(normalizedSearch)
      )
    })
  }, [bookings, guests, search])

  const handleCheckIn = async (bookingId) => {
    setProcessingId(bookingId)
    const prevBookings = bookings
    setBookings((list) =>
      list.map((b) => (b.id === bookingId ? { ...b, status: 'checked-in' } : b))
    )
    try {
      await bookingsApi.updateBookingStatus(bookingId, 'checked-in')
    } catch (_) {
      setBookings(prevBookings)
    }
    finally {
      setProcessingId(null)
    }
  }

  return (
    <>
      <div className="header">
        <div className="header-left">
          <h1>Check-In</h1>
          <p>Process guest check-ins</p>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="search-box">
            <input
              type="text"
              placeholder="Search by guest name, booking ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Pending Check-Ins</h3>
          <span className="badge badge-info">{pendingCheckins.length} pending</span>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Booking ID</th>
                  <th>Guest</th>
                  <th>Room</th>
                  <th>Check-In Date</th>
                  <th>Nights</th>
                  <th>Amount</th>
                  <th>Paid</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8}>Loading…</td></tr>
                ) : pendingCheckins.length === 0 ? (
                  <tr><td colSpan={8}>No pending check-ins</td></tr>
                ) : (
                  pendingCheckins.map((b) => {
                    const guest = getGuest(b.guestId)
                    const room = getRoom(b.roomId)
                    return (
                      <tr key={b.id}>
                        <td title={b.id}>#{String(b.id).slice(0, 8)}</td>
                        <td>{guest?.name ?? '—'}</td>
                        <td>{room?.number ?? b.roomId}</td>
                        <td>{formatDate(b.checkIn)}</td>
                        <td>{countNights(b.checkIn, b.checkOut)}</td>
                        <td>${Number(b.totalAmount ?? 0).toFixed(0)}</td>
                        <td>${Number(b.paidAmount ?? 0).toFixed(0)}</td>
                        <td>
                          <button
                            type="button"
                            className="btn-primary"
                            style={{ padding: '6px 12px', fontSize: 12 }}
                            onClick={() => handleCheckIn(b.id)}
                            disabled={processingId === b.id}
                          >
                            {processingId === b.id ? '…' : 'Check In'}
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

export default ReceptionCheckinPage
