import { useState, useEffect } from 'react'
import * as roomsApi from '../api/rooms.js'

function ReceptionRoomsPage() {
  const [rooms, setRooms] = useState([])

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

  return (
    <div className="page">
      <div className="page-header">
        <h1>Room Management</h1>
        <p>View and manage hotel rooms</p>
      </div>

      <div className="page-content">
        <div className="content-card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Room Number</th>
                  <th>Type</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Capacity</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((room) => (
                  <tr key={room.id}>
                    <td>Room {room.number}</td>
                    <td>{room.type}</td>
                    <td>${room.price}</td>
                    <td>
                      <span className={`badge badge-${room.status}`}>
                        {room.status}
                      </span>
                    </td>
                    <td>{room.capacity} guests</td>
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

export default ReceptionRoomsPage
