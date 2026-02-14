import { useState, useEffect } from 'react'
import * as roomsApi from '../api/rooms.js'

function HousekeeperRoomsPage() {
  const [rooms, setRooms] = useState([])
  const [filter, setFilter] = useState('all')

  const loadRooms = async () => {
    try {
      const data = await roomsApi.getAllRooms()
      setRooms(data)
    } catch (error) {
      console.error('Failed to load rooms:', error)
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      loadRooms()
    })
  }, [])

  const filteredRooms = rooms.filter((room) => {
    if (filter === 'all') return true
    if (filter === 'clean') return room.status === 'available' || room.status === 'clean'
    if (filter === 'dirty') return room.status === 'dirty' || room.status === 'maintenance'
    if (filter === 'cleaning') return room.status === 'cleaning'
    return true
  })

  return (
    <div className="page">
      <div className="page-header">
        <h1>Room Status</h1>
        <p>View and update room cleaning status</p>
      </div>

      <div className="page-toolbar">
        <div className="filter-buttons">
          <button
            type="button"
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All Rooms
          </button>
          <button
            type="button"
            className={`filter-btn ${filter === 'clean' ? 'active' : ''}`}
            onClick={() => setFilter('clean')}
          >
            Clean
          </button>
          <button
            type="button"
            className={`filter-btn ${filter === 'dirty' ? 'active' : ''}`}
            onClick={() => setFilter('dirty')}
          >
            Needs Cleaning
          </button>
          <button
            type="button"
            className={`filter-btn ${filter === 'cleaning' ? 'active' : ''}`}
            onClick={() => setFilter('cleaning')}
          >
            In Progress
          </button>
        </div>
      </div>

      <div className="page-content">
        <div className="content-card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Room Number</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Last Cleaned</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRooms.map((room) => (
                  <tr key={room.id}>
                    <td>Room {room.number}</td>
                    <td>{room.type}</td>
                    <td>
                      <span className={`badge badge-${room.status}`}>
                        {room.status}
                      </span>
                    </td>
                    <td>Today</td>
                    <td>
                      <button
                        type="button"
                        className="action-btn"
                        title="Mark as cleaning"
                      >
                        <i className="fas fa-broom" />
                      </button>
                      <button
                        type="button"
                        className="action-btn"
                        title="Mark as clean"
                      >
                        <i className="fas fa-check" />
                      </button>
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

export default HousekeeperRoomsPage
