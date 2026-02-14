import { useState, useEffect } from 'react'
import * as roomsApi from '../api/rooms.js'

function HousekeeperDashboardPage() {
  const [stats, setStats] = useState({
    totalRooms: 0,
    cleanRooms: 0,
    dirtyRooms: 0,
    inProgressRooms: 0,
  })
  const [rooms, setRooms] = useState([])

  const loadDashboardData = async () => {
    try {
      const allRooms = await roomsApi.getAllRooms()

      setStats({
        totalRooms: allRooms.length,
        cleanRooms: allRooms.filter((r) => r.status === 'available' || r.status === 'clean').length,
        dirtyRooms: allRooms.filter((r) => r.status === 'dirty' || r.status === 'maintenance').length,
        inProgressRooms: allRooms.filter((r) => r.status === 'cleaning').length,
      })

      setRooms(allRooms.filter((r) => r.status !== 'available'))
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
        <h1>Housekeeping Dashboard</h1>
        <p>Welcome to the housekeeping panel</p>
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
            <i className="fas fa-check-circle" />
          </div>
          <div className="stat-content">
            <h3>{stats.cleanRooms}</h3>
            <p>Clean Rooms</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-broom" />
          </div>
          <div className="stat-content">
            <h3>{stats.dirtyRooms}</h3>
            <p>Needs Cleaning</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <i className="fas fa-spinner" />
          </div>
          <div className="stat-content">
            <h3>{stats.inProgressRooms}</h3>
            <p>In Progress</p>
          </div>
        </div>
      </div>

      <div className="page-content">
        <div className="content-card">
          <div className="card-header">
            <h2>Rooms Requiring Attention</h2>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Room Number</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Priority</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((room) => (
                  <tr key={room.id}>
                    <td>Room {room.number}</td>
                    <td>{room.type}</td>
                    <td>
                      <span className={`badge badge-${room.status}`}>
                        {room.status}
                      </span>
                    </td>
                    <td>
                      <span className="badge badge-warning">Normal</span>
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

export default HousekeeperDashboardPage
