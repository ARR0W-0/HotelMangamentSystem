import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { guestsApi } from '../api/guests.js'
import { roomsApi } from '../api/rooms.js'
import { bookingsApi } from '../api/bookings.js'
import { normalizeBooking, normalizeGuest, normalizeRoom, normalizeRoomType } from '../utils/dataNormalizers.js'

function ReceptionBookingsPage() {
  const navigate = useNavigate()
  const [guests, setGuests] = useState([])
  const [rooms, setRooms] = useState([])
  const [roomTypes, setRoomTypes] = useState([])
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [guestId, setGuestId] = useState('')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [roomId, setRoomId] = useState('')
  const [adults, setAdults] = useState(1)
  const [children, setChildren] = useState(0)
  const [specialRequests, setSpecialRequests] = useState('')
  const [paidAmount, setPaidAmount] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Get today's date in YYYY-MM-DD format for min date
  const getTodayDate = () => {
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, '0')
    const day = String(today.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  // Get minimum check-out date (check-in + 1 day)
  const getMinCheckOutDate = () => {
    if (!checkIn) return getTodayDate()
    const checkInDate = new Date(checkIn)
    if (Number.isNaN(checkInDate.getTime())) return getTodayDate()
    const nextDay = new Date(checkInDate)
    nextDay.setDate(nextDay.getDate() + 1)
    const year = nextDay.getFullYear()
    const month = String(nextDay.getMonth() + 1).padStart(2, '0')
    const day = String(nextDay.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  // Validate dates when they change
  const handleCheckInChange = (e) => {
    const newCheckIn = e.target.value
    setCheckIn(newCheckIn)
    // If check-out is before new check-in, clear it
    if (checkOut && newCheckIn) {
      const checkInDate = new Date(newCheckIn)
      const checkOutDate = new Date(checkOut)
      if (checkOutDate <= checkInDate) {
        setCheckOut('')
        setError('Check-out date must be after check-in date.')
      } else {
        setError('')
      }
    }
  }

  const handleCheckOutChange = (e) => {
    const newCheckOut = e.target.value
    setCheckOut(newCheckOut)
    // Validate check-out is after check-in
    if (checkIn && newCheckOut) {
      const checkInDate = new Date(checkIn)
      const checkOutDate = new Date(newCheckOut)
      if (checkOutDate <= checkInDate) {
        setError('Check-out date must be after check-in date.')
      } else {
        setError('')
      }
    }
  }

  const load = async () => {
    setLoading(true)
    try {
      const [gList, rList, tList, bList] = await Promise.all([
        guestsApi.getGuests(),
        roomsApi.getRooms(),
        roomsApi.getRoomTypes(),
        bookingsApi.getBookings(),
      ])
      setGuests((Array.isArray(gList) ? gList : []).map(normalizeGuest))
      setRooms((Array.isArray(rList) ? rList : []).map(normalizeRoom))
      setRoomTypes((Array.isArray(tList) ? tList : []).map(normalizeRoomType))
      setBookings((Array.isArray(bList) ? bList : []).map(normalizeBooking))
    } catch (_) { }
    finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const availableRooms = useMemo(() => {
    if (!checkIn || !checkOut) {
      return []
    }

    const requestedIn = new Date(checkIn)
    const requestedOut = new Date(checkOut)
    if (Number.isNaN(requestedIn.getTime()) || Number.isNaN(requestedOut.getTime())) {
      return []
    }

    const hasOverlap = (roomId) =>
      bookings.some((booking) => {
        const status = (booking.status ?? '').toString().toLowerCase()
        if (status === 'cancelled' || status === 'checked-out') return false
        if (String(booking.roomId) !== String(roomId)) return false

        const existingIn = new Date(booking.checkIn)
        const existingOut = new Date(booking.checkOut)
        if (Number.isNaN(existingIn.getTime()) || Number.isNaN(existingOut.getTime())) return false

        return requestedIn < existingOut && requestedOut > existingIn
      })

    return rooms.filter((room) => {
      const status = (room.status ?? '').toString().toLowerCase()
      if (status === 'maintenance') return false
      return !hasOverlap(room.id)
    })
  }, [rooms, bookings, checkIn, checkOut])
  const selectedRoom = roomId ? rooms.find((r) => String(r.id) === String(roomId)) : null
  const getRoomType = (typeId) => roomTypes.find((t) => t.id === typeId)
  const roomType = selectedRoom ? getRoomType(selectedRoom.typeId) : null
  const nights = checkIn && checkOut ? Math.max(0, Math.ceil((new Date(checkOut) - new Date(checkIn)) / 864e5)) : 0
  const totalAmount = roomType && nights ? roomType.price * nights : 0

  const handleConfirm = async () => {
    setError('')
    if (!guestId || !checkIn || !checkOut || !roomId) {
      setError('Please select guest, dates and room.')
      return
    }
    // Validate date range
    const checkInDate = new Date(checkIn)
    const checkOutDate = new Date(checkOut)
    if (checkOutDate <= checkInDate) {
      setError('Check-out date must be after check-in date.')
      return
    }
    // Validate dates are not in the past
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (checkInDate < today) {
      setError('Check-in date cannot be in the past.')
      return
    }
    setSaving(true)
    try {
      await bookingsApi.createBooking({
        guestId,
        roomId,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        adults: Number(adults),
        children: Number(children),
        specialRequests: specialRequests.trim(),
      })
      navigate('/reception/manage')
    } catch (e) {
      setError(e?.message ?? 'Booking failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="header">
        <div className="header-left">
          <h1>New Booking</h1>
          <p>Create a new room reservation</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3>Booking Details</h3>
          </div>
          <div className="card-body">
            {error && <p style={{ color: 'var(--neon-red)', marginBottom: 10 }}>{error}</p>}
            <div className="form-group" style={{ marginBottom: 15 }}>
              <label>Select Guest</label>
              <select
                className="search-box input"
                value={guestId}
                onChange={(e) => setGuestId(e.target.value)}
                style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border-input)', background: 'var(--surface-input)', color: 'var(--text-white)' }}
              >
                <option value="">— Select Guest —</option>
                {guests.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 15 }}>
              <label>Check-In Date</label>
              <input
                type="date"
                min={getTodayDate()}
                value={checkIn}
                onChange={handleCheckInChange}
                style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border-input)', background: 'var(--surface-input)', color: 'var(--text-white)' }}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 15 }}>
              <label>Check-Out Date</label>
              <input
                type="date"
                min={getMinCheckOutDate()}
                value={checkOut}
                onChange={handleCheckOutChange}
                style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border-input)', background: 'var(--surface-input)', color: 'var(--text-white)' }}
              />
              {checkIn && checkOut && new Date(checkOut) <= new Date(checkIn) && (
                <p style={{ color: 'var(--neon-red)', fontSize: 12, marginTop: 5, marginBottom: 0 }}>
                  Check-out must be after check-in date.
                </p>
              )}
            </div>
            <div className="form-group" style={{ marginBottom: 15 }}>
              <label>Select Room</label>
              <select
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border-input)', background: 'var(--surface-input)', color: 'var(--text-white)' }}
              >
                <option value="">— Select Room —</option>
                {availableRooms.map((r) => {
                  const type = getRoomType(r.typeId)
                  return (
                    <option key={r.id} value={r.id}>Room {r.number} – {type?.name} (${type?.price ?? 0}/night)</option>
                  )
                })}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 15 }}>
              <label>Adults</label>
              <input
                type="number"
                min={1}
                value={adults}
                onChange={(e) => setAdults(Number(e.target.value))}
                style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border-input)', background: 'var(--surface-input)', color: 'var(--text-white)' }}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 15 }}>
              <label>Children</label>
              <input
                type="number"
                min={0}
                value={children}
                onChange={(e) => setChildren(Number(e.target.value))}
                style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border-input)', background: 'var(--surface-input)', color: 'var(--text-white)' }}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 15 }}>
              <label>Advance payment ($)</label>
              <input
                type="number"
                min={0}
                step={0.01}
                value={paidAmount}
                onChange={(e) => setPaidAmount(Number(e.target.value) || 0)}
                style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border-input)', background: 'var(--surface-input)', color: 'var(--text-white)' }}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 15 }}>
              <label>Special Requests</label>
              <textarea
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                rows={3}
                placeholder="Any special requests..."
                style={{ width: '100%', padding: 10, borderRadius: 10, border: '1px solid var(--border-input)', background: 'var(--surface-input)', color: 'var(--text-white)' }}
              />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Booking Summary</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gap: 15 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: 10, background: 'var(--surface-input)', borderRadius: 8 }}>
                <span>Room</span>
                <strong>{selectedRoom ? `Room ${selectedRoom.number}` : '–'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: 10, background: 'var(--surface-input)', borderRadius: 8 }}>
                <span>Room Type</span>
                <strong>{roomType?.name ?? '–'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: 10, background: 'var(--surface-input)', borderRadius: 8 }}>
                <span>Price/Night</span>
                <strong>{roomType ? `$${roomType.price}` : '–'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: 10, background: 'var(--surface-input)', borderRadius: 8 }}>
                <span>Nights</span>
                <strong>{nights}</strong>
              </div>
              <hr style={{ borderColor: 'var(--border-subtle)' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: 15, background: 'var(--neon-blue)', color: '#fff', borderRadius: 8 }}>
                <span style={{ fontSize: 18 }}>Total Amount</span>
                <strong style={{ fontSize: 24 }}>${totalAmount}</strong>
              </div>
            </div>
            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%', marginTop: 20 }}
              onClick={handleConfirm}
              disabled={saving || !guestId || !checkIn || !checkOut || !roomId}
            >
              <i className="fas fa-check" /> {saving ? 'Creating…' : 'Confirm Booking'}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

export default ReceptionBookingsPage
