import { useEffect, useMemo, useState } from 'react'
import {
  bookings as bookingsFallback,
  calculateRevenue,
  getTodayBookings,
  guests as guestsFallback,
  rooms as roomsFallback,
} from '../data/hotelData.js'
import { bookingsApi, guestsApi, roomsApi } from '../api/index.js'

function AdminDashboardPage() {
  const useApi = Boolean(import.meta.env.VITE_API_URL?.trim())
  const [rooms, setRooms] = useState(() => (useApi ? [] : roomsFallback))
  const [bookings, setBookings] = useState(() => (useApi ? [] : bookingsFallback))
  const [guests, setGuests] = useState(() => (useApi ? [] : guestsFallback))
  const [loading, setLoading] = useState(useApi)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!useApi) return
    let active = true
    queueMicrotask(() => {
      if (!active) return
      setLoading(true)
      setError('')

      Promise.all([roomsApi.getRooms(), bookingsApi.getBookings(), guestsApi.getGuests()])
        .then(([roomsData, bookingsData, guestsData]) => {
          if (!active) return
          setRooms(roomsData)
          setBookings(bookingsData)
          setGuests(guestsData)
        })
        .catch((err) => {
          if (!active) return
          setError(err?.message ?? 'Failed to load dashboard data')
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

  const today = useMemo(() => new Date().toISOString().slice(0, 10), [])

  const guestMap = useMemo(() => new Map(guests.map((g) => [g.id, g])), [guests])
  const roomMap = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms])

  const totalRooms = rooms.length
  const availableRooms = rooms.filter((r) => r.status === 'available').length
  const occupiedRooms = rooms.filter((r) => r.status === 'occupied').length
  const cleaningRooms = rooms.filter((r) => r.status === 'cleaning').length

  const todayCheckins = useApi
    ? bookings.filter((b) => b.checkIn === today && b.status === 'confirmed').length
    : getTodayBookings('checkin').length

  const todayCheckouts = useApi
    ? bookings.filter((b) => b.checkOut === today && b.status === 'checked-in').length
    : getTodayBookings('checkout').length

  const todayBookings = useApi ? bookings.filter((b) => b.checkIn === today) : getTodayBookings('checkin')

  const todayRevenue = useApi
    ? todayBookings.reduce((sum, b) => sum + (b.totalAmount ?? 0), 0)
    : calculateRevenue('today')

  const occupancyRate = totalRooms
    ? Math.round((occupiedRooms / totalRooms) * 100)
    : 0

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
          <h3>{totalRooms}</h3>
          <p>Total Rooms</p>
        </div>
        <div className="stat-card" style={{ borderBottom: '3px solid var(--neon-green)' }}>
          <h3>{availableRooms}</h3>
          <p>Available</p>
        </div>
        <div className="stat-card" style={{ borderBottom: '3px solid var(--neon-red)' }}>
          <h3>{occupiedRooms}</h3>
          <p>Occupied</p>
        </div>
        <div className="stat-card" style={{ borderBottom: '3px solid var(--vibrant-orange)' }}>
          <h3>{cleaningRooms}</h3>
          <p>Cleaning</p>
        </div>
      </div>

      {loading && <p>Loading dashboard...</p>}
      {error && !loading && <p style={{ color: 'var(--accent-pink)' }}>{error}</p>}

      <div className="stats-grid" style={{ marginTop: 20 }}>
        <div className="stat-card">
          <h3>{todayCheckins}</h3>
          <p>Today&apos;s Check-ins</p>
        </div>
        <div className="stat-card">
          <h3>{todayCheckouts}</h3>
          <p>Today&apos;s Check-outs</p>
        </div>
        <div className="stat-card">
          <h3 style={{ color: 'var(--neon-green)' }}>${todayRevenue}</h3>
          <p>Today&apos;s Revenue</p>
        </div>
        <div className="stat-card">
          <h3 style={{ color: 'var(--neon-blue)' }}>{occupancyRate}%</h3>
          <p>Occupancy Rate</p>
        </div>
      </div>

      <div className="table-container" style={{ marginTop: 30 }}>
        <h3 style={{ color: 'var(--neon-blue)', marginBottom: 15 }}>
          Recent Activity &amp; Bookings
        </h3>
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Guest Name</th>
                <th>Room</th>
                <th>Nights</th>
                <th>Total Price</th>
                <th>Check-in Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {todayBookings.map((b) => {
                const guest = guestMap.get(b.guestId)
                const room = roomMap.get(b.roomId)
                const guestName = guest?.name || (guest?.firstName && guest?.lastName ? `${guest.firstName} ${guest.lastName}` : guest?.email || `Booking #${b.id}`)
                const roomNumber = room?.roomNumber || room?.number || b.roomId
                return (
                  <tr key={b.id}>
                    <td>
                      <strong>{guestName}</strong>
                    </td>
                    <td>
                      Room {roomNumber}
                    </td>
                    <td>—</td>
                    <td style={{ color: 'var(--neon-green)' }}>${b.totalAmount}</td>
                    <td>{b.checkIn}</td>
                    <td>
                      <span className="badge badge-success">{b.status}</span>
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

export default AdminDashboardPage

