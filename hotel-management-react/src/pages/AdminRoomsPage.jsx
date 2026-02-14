import { useEffect, useMemo, useState } from 'react'
import { rooms as roomsFallback, roomTypes as roomTypesFallback } from '../data/hotelData.js'
import { roomsApi } from '../api/index.js'
import { getStatusBadge } from '../utils/adminHelpers.js'
import Modal from '../components/Modal.jsx'

function AdminRoomsPage() {
  const useApi = Boolean(import.meta.env.VITE_API_URL?.trim())
  const [rooms, setRooms] = useState(() => (useApi ? [] : roomsFallback))
  const [roomTypes, setRoomTypes] = useState(() => (useApi ? [] : roomTypesFallback))
  const [loading, setLoading] = useState(useApi)
  const [error, setError] = useState('')
  const [showAddRoom, setShowAddRoom] = useState(false)
  const [createError, setCreateError] = useState('')
  const [form, setForm] = useState({ number: '', floor: '', typeId: '', baseRate: '' })
  const [currentStatus, setCurrentStatus] = useState('all')
  const [currentType, setCurrentType] = useState('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!useApi) return
    let active = true
    queueMicrotask(() => {
      if (!active) return
      setLoading(true)
      setError('')

      Promise.all([roomsApi.getRooms(), roomsApi.getRoomTypes()])
        .then(([roomsData, typesData]) => {
          if (!active) return
          setRooms(roomsData)
          setRoomTypes(typesData)
        })
        .catch((err) => {
          if (!active) return
          setError(err?.message ?? 'Failed to load rooms')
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

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      const matchesStatus = currentStatus === 'all' || r.status === currentStatus
      const matchesType = currentType === 'all' || r.typeId === currentType
      const matchesSearch = r.number.toLowerCase().includes(search.toLowerCase())
      return matchesStatus && matchesType && matchesSearch
    })
  }, [currentStatus, currentType, search])

  const handleStatusChange = (status) => {
    setCurrentStatus(status)
  }

  const handleTypeChange = (type) => {
    setCurrentType(type)
  }

  const handleFormChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
  }

  const handleCreateRoom = async (e) => {
    e.preventDefault()
    setCreateError('')

    const payload = {
      roomNumber: form.number.trim(),
      roomTypeId: form.typeId,
      floor: Number(form.floor),
      baseRate: Number(form.baseRate || 0),
    }

    if (!payload.roomNumber || !payload.roomTypeId || Number.isNaN(payload.floor)) {
      setCreateError('Please fill room number, type, and floor.')
      return
    }

    try {
      if (useApi) {
        const created = await roomsApi.createRoom(payload)
        setRooms((prev) => [created, ...prev])
      } else {
        const nextId = Math.max(0, ...rooms.map((r) => r.id)) + 1
        setRooms((prev) => [
          {
            id: nextId,
            number: payload.roomNumber,
            floor: payload.floor,
            typeId: Number(payload.roomTypeId),
            status: 'available',
            baseRate: payload.baseRate,
          },
          ...prev,
        ])
      }

      setForm({ number: '', floor: '', typeId: '', baseRate: '' })
      setShowAddRoom(false)
    } catch (err) {
      setCreateError(err?.message ?? 'Failed to add room')
    }
  }

  return (
    <>
      <header className="header">
        <div className="header-left">
          <h1>Rooms Inventory</h1>
          <p>Live status management</p>
        </div>
        <div className="header-right">
          <div className="search-wrapper">
            <i className="fas fa-search" />
            <input
              type="text"
              placeholder="Search room #..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="btn-primary" type="button" onClick={() => setShowAddRoom(true)}>
            + Add Room
          </button>
        </div>
      </header>

      <Modal isOpen={showAddRoom} onClose={() => setShowAddRoom(false)} title="Add Room">
        <form onSubmit={handleCreateRoom} style={{ display: 'grid', gap: 15 }}>
          <div className="form-group">
            <label htmlFor="roomNumber">Room Number</label>
            <input
              id="roomNumber"
              type="text"
              value={form.number}
              onChange={handleFormChange('number')}
              placeholder="101"
            />
          </div>
          <div className="form-group">
            <label htmlFor="roomFloor">Floor</label>
            <input
              id="roomFloor"
              type="number"
              value={form.floor}
              onChange={handleFormChange('floor')}
              placeholder="1"
            />
          </div>
          <div className="form-group">
            <label htmlFor="roomType">Room Type</label>
            <select id="roomType" value={form.typeId} onChange={handleFormChange('typeId')}>
              <option value="">Select type</option>
              {roomTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="roomRate">Base Rate ($)</label>
            <input
              id="roomRate"
              type="number"
              value={form.baseRate}
              onChange={handleFormChange('baseRate')}
              placeholder="100"
            />
          </div>
          {createError && <p style={{ color: 'var(--accent-pink)', margin: '10px 0' }}>{createError}</p>}
          <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
            <button className="btn-primary" type="submit" style={{ flex: 1 }}>
              Save Room
            </button>
            <button className="btn-primary" type="button" onClick={() => setShowAddRoom(false)} style={{ flex: 1 }}>
              Cancel
            </button>
          </div>
        </form>
      </Modal>

      {loading && <p>Loading rooms...</p>}
      {error && !loading && <p style={{ color: 'var(--accent-pink)' }}>{error}</p>}

      <div className="controls-container">
        <div className="filter-group">
          <button
            className={`type-btn ${currentType === 'all' ? 'active' : ''}`}
            type="button"
            onClick={() => handleTypeChange('all')}
          >
            All Types
          </button>
          {roomTypes.map((t) => (
            <button
              key={t.id}
              className={`type-btn ${currentType === t.id ? 'active' : ''}`}
              type="button"
              onClick={() => handleTypeChange(t.id)}
            >
              {t.name}
            </button>
          ))}
        </div>
        <div className="filter-group" style={{ marginTop: 10 }}>
          <button
            className={`filter-btn ${currentStatus === 'all' ? 'active' : ''}`}
            type="button"
            onClick={() => handleStatusChange('all')}
          >
            All Status
          </button>
          <button
            className={`filter-btn ${currentStatus === 'available' ? 'active' : ''}`}
            type="button"
            onClick={() => handleStatusChange('available')}
          >
            Available
          </button>
          <button
            className={`filter-btn ${currentStatus === 'occupied' ? 'active' : ''}`}
            type="button"
            onClick={() => handleStatusChange('occupied')}
          >
            Occupied
          </button>
          <button
            className={`filter-btn ${currentStatus === 'cleaning' ? 'active' : ''}`}
            type="button"
            onClick={() => handleStatusChange('cleaning')}
          >
            Cleaning
          </button>
        </div>
      </div>

      <div className="room-grid">
        {filteredRooms.map((r) => (
          <div key={r.id} className={`room-card ${r.status}`}>
            <div style={{ fontSize: 10, color: 'var(--neon-blue)', fontWeight: 800 }}>ROOM</div>
            <h4 style={{ fontSize: 22, fontWeight: 800 }}>{r.number}</h4>
            <p style={{ fontSize: 11 }}>{r.status.toUpperCase()}</p>
          </div>
        ))}
      </div>

      <div className="table-container">
        <h3 style={{ color: 'var(--neon-blue)', marginBottom: 15 }}>Detailed List</h3>
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Room #</th>
                <th>Floor</th>
                <th>Type</th>
                <th>Price</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRooms.map((r) => (
                <tr key={r.id}>
                  <td>
                    <strong>{r.number}</strong>
                  </td>
                  <td>Floor {r.floor}</td>
                  <td>{roomTypes.find((t) => t.id === r.typeId)?.name ?? r.typeId}</td>
                  <td>${r.baseRate ?? 0}</td>
                  <td>
                    <span className={`badge badge-${getStatusBadge(r.status)}`}>{r.status}</span>
                  </td>
                  <td>
                    <button className="action-btn" type="button">
                      <i className="fas fa-pen" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

export default AdminRoomsPage

