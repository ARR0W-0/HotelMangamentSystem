import { useState, useEffect } from 'react'
import * as roomsApi from '../api/rooms.js'
import * as bookingsApi from '../api/bookings.js'

function ReceptionDashboardPage() {
  const [stats, setStats] = useState({
    totalRooms: 0,
    occupiedRooms: 0,
    availableRooms: 0,
    todayCheckIns: 0,
    todayCheckOuts: 0,
    pendingBookings: 0,
  })
  const [recentBookings, setRecentBookings] = useState([])

  const loadDashboardData = async () => {
    try {
      const [rooms, bookings] = await Promise.all([
        roomsApi.getAllRooms(),
        bookingsApi.getAllBookings(),
      ])

      const today = new Date().toISOString().split('T')[0]
      const todayCheckIns = bookings.filter((b) => b.checkIn === today).length
      const todayCheckOuts = bookings.filter((b) => b.checkOut === today).length
      const pendingBookings = bookings.filter((b) => b.status === 'pending').length

      setStats({
        totalRooms: rooms.length,
        occupiedRooms: rooms.filter((r) => r.status === 'occupied').length,
        availableRooms: rooms.filter((r) => r.status === 'available').length,
        todayCheckIns,
        todayCheckOuts,
        pendingBookings,
      })

      setRecentBookings(bookings.slice(0, 5))
    } catch (error) {
      console.error('Failed to load dashboard data:', error)
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      loadDashboardData()
    })
  }, [])

  return (
    <div className="page">
      <div className="page-header">
        <h1>Reception Dashboard</h1>
        <p>Welcome to the reception panel</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-door-open" />
          </div>
          <div className="stat-content">
            <h3>{stats.totalRooms}</h3>
            <p>Total Rooms</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-bed" />
          </div>
          <div className="stat-content">
            <h3>{stats.occupiedRooms}</h3>
            <p>Occupied Rooms</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-check-circle" />
          </div>
          <div className="stat-content">
            <h3>{stats.availableRooms}</h3>
            <p>Available Rooms</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-sign-in-alt" />
          </div>
          <div className="stat-content">
            <h3>{stats.todayCheckIns}</h3>
            <p>Today Check-ins</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-sign-out-alt" />
          </div>
          <div className="stat-content">
            <h3>{stats.todayCheckOuts}</h3>
            <p>Today Check-outs</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-clock" />
          </div>
          <div className="stat-content">
            <h3>{stats.pendingBookings}</h3>
            <p>Pending Bookings</p>
          </div>
        </div>
      </div>

      <div className="page-content">
        <div className="content-card">
          <div className="card-header">
            <h2>Recent Bookings</h2>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Guest Name</th>
                  <th>Room</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>{booking.guestName}</td>
                    <td>Room {booking.roomNumber}</td>
                    <td>{booking.checkIn}</td>
                    <td>{booking.checkOut}</td>
                    <td>
                      <span className={`badge badge-${booking.status}`}>
                        {booking.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ReceptionDashboardPage
