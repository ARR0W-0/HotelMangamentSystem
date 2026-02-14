import { useEffect, useMemo, useState } from 'react'
import { roomsApi } from '../api/rooms.js'
import { guestsApi } from '../api/guests.js'
import { bookingsApi } from '../api/bookings.js'
import {
  normalizeBooking,
  normalizeGuest,
  normalizeRoom,
  normalizeRoomType,
} from '../utils/dataNormalizers.js'

const MS_PER_DAY = 86400000
const REVENUE_STATUSES = new Set(['confirmed', 'checked-in', 'checked-out'])

const toStartOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())

const parseDateOnly = (value) => {
  if (!value) return null

  if (value instanceof Date) {
    return toStartOfDay(value)
  }

  const raw = typeof value === 'string' ? value.trim() : `${value}`.trim()
  if (!raw) return null

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [year, month, day] = raw.split('-').map(Number)
    return new Date(year, month - 1, day)
  }

  const parsed = new Date(raw)
  if (Number.isNaN(parsed.getTime())) {
    return null
  }

  return toStartOfDay(parsed)
}

const isSameDay = (a, b) => Boolean(a && b && a.getTime() === b.getTime())
const isWithinRange = (date, start, end) => Boolean(date && date >= start && date <= end)

const todayAtMidnight = toStartOfDay(new Date())
const weekStartDefault = new Date(todayAtMidnight.getTime() - 6 * MS_PER_DAY)
const monthStartDefault = new Date(todayAtMidnight.getTime() - 29 * MS_PER_DAY)

function formatCurrency(amount) {
  const resolved = Number(amount ?? 0)
  return `$${resolved.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function AdminReportsPage() {
  const [rooms, setRooms] = useState([])
  const [roomTypes, setRoomTypes] = useState([])
  const [guests, setGuests] = useState([])
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    ;(async () => {
      try {
        const [rList, tList, gList, bList] = await Promise.all([
          roomsApi.getRooms(),
          roomsApi.getRoomTypes(),
          guestsApi.getGuests(),
          bookingsApi.getBookings(),
        ])

        if (!active) {
          return
        }

        const normalizedRooms = (Array.isArray(rList) ? rList : []).map(normalizeRoom)
        const normalizedTypes = (Array.isArray(tList) ? tList : []).map(normalizeRoomType)
        const normalizedGuests = (Array.isArray(gList) ? gList : []).map(normalizeGuest)
        const normalizedBookings = (Array.isArray(bList) ? bList : []).map(normalizeBooking)

        setRooms(normalizedRooms)
        setRoomTypes(normalizedTypes)
        setGuests(normalizedGuests)
        setBookings(normalizedBookings)
      } catch (_) {
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    })()

    return () => {
      active = false
    }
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
        const room = booking.roomId ? roomsById.get(booking.roomId) : undefined
        const nightlyRate = room?.baseRate ?? 0
        const nightsRaw = checkInDate && checkOutDate ? Math.round((checkOutDate - checkInDate) / MS_PER_DAY) : 0
        const nights = nightsRaw > 0 ? nightsRaw : 0
        const fallbackTotal = nights > 0 ? nightlyRate * nights : 0
        const resolvedTotal = booking.totalAmount > 0 ? booking.totalAmount : fallbackTotal

        return {
          ...booking,
          checkInDate,
          checkOutDate,
          computedTotal: resolvedTotal,
        }
      }),
    [bookings, roomsById]
  )

  const revenueEligibleBookings = useMemo(
    () => bookingsWithDerived.filter((booking) => REVENUE_STATUSES.has(booking.status)),
    [bookingsWithDerived]
  )

  const todayDate = todayAtMidnight
  const weekStart = weekStartDefault
  const monthStart = monthStartDefault

  const revenueToday = useMemo(
    () =>
      revenueEligibleBookings.reduce((total, booking) => {
        if (isSameDay(booking.checkInDate, todayDate) || isSameDay(booking.checkOutDate, todayDate)) {
          return total + booking.computedTotal
        }
        return total
      }, 0),
    [revenueEligibleBookings]
  )

  const revenueWeek = useMemo(
    () =>
      revenueEligibleBookings.reduce((total, booking) => {
        if (
          isWithinRange(booking.checkInDate, weekStart, todayDate) ||
          isWithinRange(booking.checkOutDate, weekStart, todayDate)
        ) {
          return total + booking.computedTotal
        }
        return total
      }, 0),
    [revenueEligibleBookings]
  )

  const revenueMonth = useMemo(
    () =>
      revenueEligibleBookings.reduce((total, booking) => {
        if (
          isWithinRange(booking.checkInDate, monthStart, todayDate) ||
          isWithinRange(booking.checkOutDate, monthStart, todayDate)
        ) {
          return total + booking.computedTotal
        }
        return total
      }, 0),
    [revenueEligibleBookings]
  )

  const availableCount = rooms.filter((room) => room.status === 'available').length
  const occupiedCount = rooms.filter((room) => room.status === 'occupied').length
  const cleaningCount = rooms.filter((room) => room.status === 'cleaning').length
  const maintenanceCount = rooms.filter((room) => room.status === 'maintenance').length

  const occupancyByType = useMemo(
    () =>
      roomTypes.map((type) => {
        const typeRooms = rooms.filter((room) => room.typeId === type.id)
        const occupied = typeRooms.filter((room) => room.status === 'occupied').length
        const rate = typeRooms.length ? Math.round((occupied / typeRooms.length) * 100) : 0
        return { ...type, total: typeRooms.length, occupied, rate }
      }),
    [rooms, roomTypes]
  )

  const guestVisitStats = useMemo(() => {
    const counts = new Map()
    revenueEligibleBookings.forEach((booking) => {
      if (!booking.guestId) {
        return
      }
      counts.set(booking.guestId, (counts.get(booking.guestId) ?? 0) + 1)
    })

    return guests.map((guest) => ({
      ...guest,
      visits: counts.get(guest.id) ?? 0,
    }))
  }, [guests, revenueEligibleBookings])

  const topGuests = useMemo(
    () =>
      guestVisitStats
        .filter((guest) => guest.visits > 0)
        .sort((a, b) => {
          if (b.visits !== a.visits) {
            return b.visits - a.visits
          }
          return a.name.localeCompare(b.name)
        })
        .slice(0, 5),
    [guestVisitStats]
  )

  const renderCurrency = (value) => (loading ? '…' : formatCurrency(value))

  return (
    <>
      <div className="header">
        <div className="header-left">
          <h1>Reports &amp; Analytics</h1>
          <p>View hotel performance metrics</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon green">
            <i className="fas fa-dollar-sign" />
          </div>
          <div className="stat-info">
            <h3>{renderCurrency(revenueToday)}</h3>
            <p>Today&apos;s Revenue</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue">
            <i className="fas fa-calendar-week" />
          </div>
          <div className="stat-info">
            <h3>{renderCurrency(revenueWeek)}</h3>
            <p>This Week</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon cyan">
            <i className="fas fa-calendar-alt" />
          </div>
          <div className="stat-info">
            <h3>{renderCurrency(revenueMonth)}</h3>
            <p>This Month</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange">
            <i className="fas fa-chart-line" />
          </div>
          <div className="stat-info">
            <h3>—</h3>
            <p>Growth Rate</p>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3>Revenue Overview</h3>
          </div>
          <div className="card-body">
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Period</th>
                    <th>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Today</td>
                    <td>{renderCurrency(revenueToday)}</td>
                  </tr>
                  <tr>
                    <td>This Week</td>
                    <td>{renderCurrency(revenueWeek)}</td>
                  </tr>
                  <tr>
                    <td>This Month</td>
                    <td>{renderCurrency(revenueMonth)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Occupancy Report</h3>
          </div>
          <div className="card-body">
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Room Type</th>
                    <th>Total</th>
                    <th>Occupied</th>
                    <th>Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={4}>Loading…</td></tr>
                  ) : occupancyByType.length ? (
                    occupancyByType.map((row) => (
                      <tr key={row.id}>
                        <td>{row.name}</td>
                        <td>{row.total}</td>
                        <td>{row.occupied}</td>
                        <td>{row.rate}%</td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan={4}>No rooms found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Room Status Summary</h3>
        </div>
        <div className="card-body">
          <div className="stats-grid">
            <div style={{ textAlign: 'center', padding: 20, background: 'rgba(52, 211, 153, 0.1)', borderRadius: 10 }}>
              <h2 style={{ color: 'var(--neon-green)', fontSize: 36 }}>{loading ? '…' : availableCount}</h2>
              <p>Available</p>
            </div>
            <div style={{ textAlign: 'center', padding: 20, background: 'rgba(239, 68, 68, 0.1)', borderRadius: 10 }}>
              <h2 style={{ color: 'var(--neon-red)', fontSize: 36 }}>{loading ? '…' : occupiedCount}</h2>
              <p>Occupied</p>
            </div>
            <div style={{ textAlign: 'center', padding: 20, background: 'rgba(245, 158, 11, 0.1)', borderRadius: 10 }}>
              <h2 style={{ color: 'var(--vibrant-orange)', fontSize: 36 }}>{loading ? '…' : cleaningCount}</h2>
              <p>Cleaning</p>
            </div>
            <div style={{ textAlign: 'center', padding: 20, background: 'rgba(100, 116, 139, 0.1)', borderRadius: 10 }}>
              <h2 style={{ color: 'var(--text-dim)', fontSize: 36 }}>{loading ? '…' : maintenanceCount}</h2>
              <p>Maintenance</p>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Top Guests by Visits</h3>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Guest Name</th>
                  <th>Total Visits</th>
                  <th>Nationality</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={4}>Loading…</td></tr>
                ) : topGuests.length ? (
                  topGuests.map((guest, index) => (
                    <tr key={guest.id}>
                      <td>{index + 1}</td>
                      <td>{guest.name}</td>
                      <td>{guest.visits}</td>
                      <td>{guest.nationality || '—'}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={4}>No guest stays recorded</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  )
}

export default AdminReportsPage
