import { useEffect, useMemo, useState } from 'react'
import { roomsApi } from '../api/rooms.js'
import { bookingsApi } from '../api/bookings.js'
import { normalizeBooking, normalizeRoom } from '../utils/dataNormalizers.js'
import { getStatusBadge } from '../utils/adminHelpers.js'

const MS_PER_DAY = 86400000
const pad2 = (value) => String(value).padStart(2, '0')
const getLocalDateKey = (raw = new Date()) => {
  const date = raw instanceof Date ? raw : new Date(raw)
  if (Number.isNaN(date.getTime())) {
    return typeof raw === 'string' ? raw.slice(0, 10) : ''
  }
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}
const TODAY_ISO = getLocalDateKey(new Date())
const REVENUE_STATUSES = new Set(['confirmed', 'checked-in', 'checked-out'])
const CHECK_IN_STATUSES = new Set(['confirmed', 'pending', 'checked-in'])
const CHECK_OUT_STATUSES = new Set(['checked-out'])

const parseDateOnly = (value) => {
  if (!value) return null
  if (value instanceof Date) {
    return new Date(value.getFullYear(), value.getMonth(), value.getDate())
  }

  const raw = `${value}`.trim()
  if (!raw) return null

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [year, month, day] = raw.split('-').map(Number)
    return new Date(year, month - 1, day)
  }

  const parsed = new Date(raw)
  return Number.isNaN(parsed.getTime())
    ? null
    : new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate())
}

const isSameDay = (left, rightIso) => {
  const right = parseDateOnly(rightIso)
  if (!left || !right) return false
  return left.getTime() === right.getTime()
}

const formatDate = (value) => {
  if (!value) return '—'
  const parsed = parseDateOnly(value)
  if (!parsed) return value
  return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

const computeBookingFinancials = (booking, roomLookup) => {
  if (!booking) {
    return { total: 0 }
  }

  const room = booking.roomId ? roomLookup.get(booking.roomId) : undefined
  const nightlyRate = room?.baseRate ?? 0
  const checkInDate = parseDateOnly(booking.checkIn)
  const checkOutDate = parseDateOnly(booking.checkOut)
  const nightsRaw = checkInDate && checkOutDate ? Math.ceil((checkOutDate - checkInDate) / MS_PER_DAY) : 0
  const nights = Number.isFinite(nightsRaw) && nightsRaw > 0 ? nightsRaw : 0
  const fallbackTotal = nights > 0 ? nightlyRate * nights : 0
  const resolvedTotal = booking.totalAmount > 0 ? booking.totalAmount : fallbackTotal
  return { total: Number.isFinite(resolvedTotal) ? resolvedTotal : 0 }
}

const formatCurrency = (value) => {
  const numeric = Number(value ?? 0)
  return `$${numeric.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function AdminDashboardPage() {
  const [rooms, setRooms] = useState([])
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const [rList, bList] = await Promise.all([roomsApi.getRooms(), bookingsApi.getBookings()])
      const normalizedRooms = (Array.isArray(rList) ? rList : []).map(normalizeRoom)
      const normalizedBookings = (Array.isArray(bList) ? bList : []).map(normalizeBooking)
      setRooms(normalizedRooms)
      setBookings(normalizedBookings)
    } catch (_) {}
    finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const roomsById = useMemo(() => {
    const map = new Map()
    rooms.forEach((room) => {
      if (room?.id) {
        map.set(room.id, room)
      }
    })
    return map
  }, [rooms])

  const bookingsWithDerived = useMemo(
    () =>
      bookings.map((booking) => {
        const checkInDate = parseDateOnly(booking.checkIn)
        const checkOutDate = parseDateOnly(booking.checkOut)
        const financials = computeBookingFinancials(booking, roomsById)
        return {
          ...booking,
          checkInDate,
          checkOutDate,
          financials,
        }
      }),
    [bookings, roomsById]
  )

  const normalizeStatus = (value) => (value ?? '').toLowerCase()
  const totalRooms = rooms.length
  const availableRooms = rooms.filter((room) => normalizeStatus(room.status) === 'available').length
  const occupiedRooms = rooms.filter((room) => normalizeStatus(room.status) === 'occupied').length
  const cleaningRooms = rooms.filter((room) => normalizeStatus(room.status) === 'cleaning').length
  const reservedRooms = rooms.filter((room) => normalizeStatus(room.status) === 'reserved').length

  const todayCheckins = useMemo(
    () =>
      bookingsWithDerived.filter(
        (booking) => CHECK_IN_STATUSES.has(booking.status) && isSameDay(booking.checkInDate, TODAY_ISO)
      ).length,
    [bookingsWithDerived]
  )

  const todayCheckouts = useMemo(
    () =>
      bookingsWithDerived.filter(
        (booking) => CHECK_OUT_STATUSES.has(booking.status) && isSameDay(booking.checkOutDate, TODAY_ISO)
      ).length,
    [bookingsWithDerived]
  )

  const todayRevenue = useMemo(
    () =>
      bookingsWithDerived.reduce((sum, booking) => {
        if (
          !REVENUE_STATUSES.has(booking.status)
        ) {
          return sum
        }

        if (
          isSameDay(booking.checkInDate, TODAY_ISO) ||
          isSameDay(booking.checkOutDate, TODAY_ISO)
        ) {
          return sum + booking.financials.total
        }

        return sum
      }, 0),
    [bookingsWithDerived]
  )

  const occupancyRate = totalRooms ? Math.round((occupiedRooms / totalRooms) * 100) : 0

  const todayBookings = useMemo(
    () =>
      bookingsWithDerived
        .filter((booking) => CHECK_IN_STATUSES.has(booking.status) && isSameDay(booking.checkInDate, TODAY_ISO))
        .slice(0, 5),
    [bookingsWithDerived]
  )

  return (
    <>
      <div className="header">
        <div className="header-left">
          <h1>System Overview</h1>
          <p>Welcome back! Here&apos;s your real-time hotel performance.</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>{loading ? '…' : totalRooms}</h3>
          <p>Total Rooms</p>
        </div>
        <div className="stat-card" style={{ borderBottom: '3px solid var(--neon-green)' }}>
          <h3>{loading ? '…' : availableRooms}</h3>
          <p>Available</p>
        </div>
        <div className="stat-card" style={{ borderBottom: '3px solid var(--neon-red)' }}>
          <h3>{loading ? '…' : occupiedRooms}</h3>
          <p>Occupied</p>
        </div>
        <div className="stat-card" style={{ borderBottom: '3px solid var(--neon-blue)' }}>
          <h3>{loading ? '…' : reservedRooms}</h3>
          <p>Reserved</p>
        </div>
        <div className="stat-card" style={{ borderBottom: '3px solid var(--vibrant-orange)' }}>
          <h3>{loading ? '…' : cleaningRooms}</h3>
          <p>Cleaning</p>
        </div>
      </div>

      <div className="stats-grid" style={{ marginTop: 20 }}>
        <div className="stat-card">
          <h3>{loading ? '…' : todayCheckins}</h3>
          <p>Today&apos;s Check-ins</p>
        </div>
        <div className="stat-card">
          <h3>{loading ? '…' : todayCheckouts}</h3>
          <p>Today&apos;s Check-outs</p>
        </div>
        <div className="stat-card">
          <h3 style={{ color: 'var(--neon-green)' }}>{loading ? '…' : formatCurrency(todayRevenue)}</h3>
          <p>Today&apos;s Revenue</p>
        </div>
        <div className="stat-card">
          <h3 style={{ color: 'var(--neon-blue)' }}>{loading ? '…' : `${occupancyRate}%`}</h3>
          <p>Occupancy Rate</p>
        </div>
      </div>

      <div className="table-container" style={{ marginTop: 30 }}>
        <h3 style={{ color: 'var(--neon-blue)', marginBottom: 15 }}>Recent Activity &amp; Bookings</h3>
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Booking</th>
                <th>Room</th>
                <th>Total Price</th>
                <th>Check-in Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5}>Loading…</td></tr>
              ) : todayBookings.length === 0 ? (
                <tr><td colSpan={5}>No pending check-ins today</td></tr>
              ) : (
                todayBookings.map((booking) => {
                  const room = booking.roomId ? roomsById.get(booking.roomId) : undefined
                  const roomLabel = room?.number ? `Room ${room.number}` : booking.roomId ? `Room ${booking.roomId}` : '—'
                  const statusClass = getStatusBadge(booking.status)
                  const totalLabel = formatCurrency(booking.financials.total)
                  return (
                    <tr key={booking.id}>
                      <td><strong>#{booking.id}</strong></td>
                      <td>{roomLabel}</td>
                      <td style={{ color: 'var(--neon-green)' }}>{totalLabel}</td>
                      <td>{formatDate(booking.checkInDate ?? booking.checkIn)}</td>
                      <td><span className={`badge badge-${statusClass}`}>{booking.status}</span></td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

export default AdminDashboardPage
