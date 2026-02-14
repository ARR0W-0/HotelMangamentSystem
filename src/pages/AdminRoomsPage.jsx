import { useEffect, useMemo, useState } from 'react'
import { roomsApi } from '../api/rooms.js'
import { tasksApi } from '../api/tasks.js'
import { getStatusBadge } from '../utils/adminHelpers.js'
import { useDataRefresh } from '../hooks/useDataRefresh.js'

function AdminRoomsPage() {
  const [rooms, setRooms] = useState([])
  const [roomTypes, setRoomTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentStatus, setCurrentStatus] = useState('all')
  const [currentType, setCurrentType] = useState('all')
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ number: '', floor: 1, typeId: '', status: 'available', baseRate: 0 })
  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [assigningRoom, setAssigningRoom] = useState(null)
  const [assigningSaving, setAssigningSaving] = useState(false)
  const [assigningType, setAssigningType] = useState('checkout')
  const [assigningNotes, setAssigningNotes] = useState('')
  const [notification, setNotification] = useState(null)

  const formatCurrency = (value) => `$${Number(value ?? 0).toFixed(2)}`
  const formatStatus = (value) => (value ? value.charAt(0).toUpperCase() + value.slice(1) : '')

  const normalizeRoomType = (type) => ({
    id: type?.id ? String(type.id) : '',
    name: type?.name ?? 'Unnamed',
    price: Number(type?.price ?? 0),
    maxOccupancy: Number(type?.maxOccupancy ?? 0),
  })

  const normalizeRoom = (room) => {
    const typeId = room?.roomTypeId ?? room?.typeId ?? ''
    const status = (room?.status ?? '').toString().toLowerCase() || 'available'
    const rawNumber = room?.number ?? room?.roomNumber ?? ''
    const number = typeof rawNumber === 'string' ? rawNumber : rawNumber != null ? String(rawNumber) : ''

    return {
      id: room?.id ?? crypto.randomUUID?.() ?? Math.random().toString(36).slice(2),
      number,
      roomNumber: number,
      typeId: typeId ? String(typeId) : '',
      floor: Number(room?.floor ?? 0),
      status,
      baseRate: Number(room?.baseRate ?? 0),
    }
  }

  const load = async () => {
    setLoading(true)
    try {
      const [rList, tList] = await Promise.all([roomsApi.getRooms(), roomsApi.getRoomTypes()])
      const normalizedTypes = (Array.isArray(tList) ? tList : []).map(normalizeRoomType)
      setRoomTypes(normalizedTypes)

      const normalizedRooms = (Array.isArray(rList) ? rList : []).map(normalizeRoom)
      normalizedRooms.sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }))
      setRooms(normalizedRooms)

      setCurrentType((prev) => {
        if (prev === 'all') return prev
        return normalizedTypes.some((t) => t.id === prev) ? prev : 'all'
      })
    } catch (error) {
      console.error('Failed to load room data', error)
    } finally {
      setLoading(false)
    }
  }

  // Use enhanced data refresh hook for real-time updates
  const { refresh, isRefreshing, lastRefresh } = useDataRefresh(load, {
    interval: 30000, // 30 seconds
    enabled: true,
    refreshOnFocus: true,
    refreshOnVisibility: true,
  })

  useEffect(() => {
    load()
  }, [])

  const filteredRooms = useMemo(() => {
    const term = search.trim().toLowerCase()
    return rooms.filter((room) => {
      const matchesStatus = currentStatus === 'all' || room.status === currentStatus
      const matchesType = currentType === 'all' || room.typeId === currentType
      const matchesSearch = !term || room.number.toLowerCase().includes(term)
      return matchesStatus && matchesType && matchesSearch
    })
  }, [rooms, currentStatus, currentType, search])

  const getType = (typeId) => roomTypes.find((type) => type.id === typeId)
  const selectedType = getType(form.typeId)

  const getPrice = (room) => {
    if (room.baseRate && room.baseRate > 0) {
      return room.baseRate
    }
    return getType(room.typeId)?.price ?? 0
  }

  const handleTypeSelect = (nextTypeId) => {
    setForm((prev) => {
      const nextType = getType(nextTypeId)
      const currentTypeInfo = getType(prev.typeId)
      const shouldSyncRate = !prev.baseRate || prev.baseRate === Number(currentTypeInfo?.price ?? 0)

      return {
        ...prev,
        typeId: nextTypeId,
        baseRate: shouldSyncRate ? Number(nextType?.price ?? 0) : prev.baseRate,
      }
    })
  }

  const openAdd = () => {
    setEditingId(null)
    const firstType = roomTypes[0]
    setForm({
      number: '',
      floor: 1,
      typeId: firstType?.id ?? '',
      status: 'available',
      baseRate: Number(firstType?.price ?? 0),
    })
    setModalOpen(true)
  }

  const openEdit = (room) => {
    setEditingId(room.id)
    setForm({
      number: room.number,
      floor: room.floor,
      typeId: room.typeId,
      status: room.status,
      baseRate: room.baseRate || getType(room.typeId)?.price || 0,
    })
    setModalOpen(true)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (!form.number?.trim()) return

    const effectiveTypeId = form.typeId || roomTypes[0]?.id
    if (!effectiveTypeId) {
      window.alert('Create a room type before adding rooms.')
      return
    }

    setSaving(true)
    try {
      const payload = {
        roomNumber: form.number.trim(),
        floor: Number(form.floor) || 1,
        roomTypeId: effectiveTypeId,
        baseRate: Number(form.baseRate) || 0,
      }

      if (editingId) {
        await roomsApi.updateRoom(editingId, { ...payload, status: form.status })
      } else {
        await roomsApi.createRoom(payload)
      }

      setModalOpen(false)
      await load()
    } catch (error) {
      console.error('Failed to save room', error)
      window.alert(error?.message ?? 'Unable to save room')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this room? This cannot be undone.')) return
    try {
      await roomsApi.deleteRoom(id)
      await load()
    } catch (error) {
      console.error('Failed to delete room', error)
      window.alert(error?.message ?? 'Unable to delete room')
    }
  }

  const handleResetHotel = async () => {
    const confirmed = window.confirm(
      '⚠️ WARNING: This will delete ALL rooms, cleaning tasks, and reservations!\n\n' +
      'This action cannot be undone. Are you sure you want to reset the hotel data?'
    )
    if (!confirmed) return

    setResetting(true)
    try {
      await roomsApi.resetHotel()
      window.alert('Hotel data reset successfully! All rooms, tasks, and reservations have been deleted.')
      await load()
    } catch (error) {
      console.error('Failed to reset hotel', error)
      window.alert(error?.message ?? 'Unable to reset hotel data')
    } finally {
      setResetting(false)
    }
  }

  const selectedTypePrice = selectedType ? formatCurrency(selectedType.price) : null

  const openAssignCleaning = (room) => {
    setAssigningRoom(room)
    setAssigningType('checkout')
    setAssigningNotes('')
  }

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type })
    setTimeout(() => setNotification(null), 4000)
  }

  const handleCreateCleaningTask = async (event) => {
    event.preventDefault()
    if (!assigningRoom) return

    setAssigningSaving(true)
    try {
      await tasksApi.createTask({
        roomId: assigningRoom.id,
        taskType: assigningType,
        notes: assigningNotes || undefined,
      })
      showNotification(`Cleaning task for Room ${assigningRoom.number} has been created and sent to housekeeping.`, 'success')
      setAssigningRoom(null)
      await load()
    } catch (error) {
      console.error('Failed to create cleaning task', error)
      showNotification(error?.message ?? 'Unable to create cleaning task', 'error')
    } finally {
      setAssigningSaving(false)
    }
  }

  return (
    <>
      {notification && (
        <div
          style={{
            position: 'fixed',
            top: 20,
            right: 20,
            zIndex: 10000,
            padding: '16px 20px',
            background: notification.type === 'success' ? 'var(--neon-green)' : 'var(--neon-red)',
            color: '#000',
            borderRadius: '12px',
            boxShadow: `0 4px 20px ${notification.type === 'success' ? 'rgba(0, 255, 150, 0.4)' : 'rgba(255, 0, 100, 0.4)'}`,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            minWidth: 320,
            maxWidth: 480,
            animation: 'slideInRight 0.3s ease-out',
            border: `2px solid ${notification.type === 'success' ? 'rgba(0, 255, 150, 0.6)' : 'rgba(255, 0, 100, 0.6)'}`,
          }}
        >
          <i
            className={`fas ${notification.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}`}
            style={{ fontSize: 20, flexShrink: 0 }}
          />
          <div style={{ flex: 1, fontWeight: 600, fontSize: 14, lineHeight: 1.4 }}>{notification.message}</div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#000',
              cursor: 'pointer',
              fontSize: 18,
              padding: 0,
              width: 24,
              height: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: 0.7,
            }}
          >
            &times;
          </button>
          <style>
            {`
              @keyframes slideInRight {
                from {
                  transform: translateX(100%);
                  opacity: 0;
                }
                to {
                  transform: translateX(0);
                  opacity: 1;
                }
              }
            `}
          </style>
        </div>
      )}
      <header className="header">
        <div className="header-left">
          <h1>Rooms Inventory</h1>
          <p>Manage availability, types, and pricing in real-time.</p>
        </div>
        <div className="header-right">
          <div className="search-wrapper">
            <i className="fas fa-search" />
            <input
              type="text"
              placeholder="Search room #..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <button
            className="btn-primary"
            type="button"
            onClick={openAdd}
            style={{ marginRight: 10 }}
          >
            + Add Room
          </button>
          <button
            className="btn-primary"
            type="button"
            onClick={handleResetHotel}
            disabled={resetting}
            style={{
              background: 'var(--neon-red)',
              opacity: resetting ? 0.6 : 1
            }}
          >
            {resetting ? 'Resetting...' : '🔄 Reset Hotel'}
          </button>
        </div>
      </header>

      <div className="controls-container">
        <div className="filter-group">
          <button type="button" className={`type-btn ${currentType === 'all' ? 'active' : ''}`} onClick={() => setCurrentType('all')}>
            All Types
          </button>
          {roomTypes.map((type) => (
            <button
              key={type.id}
              type="button"
              className={`type-btn ${currentType === type.id ? 'active' : ''}`}
              onClick={() => setCurrentType(type.id)}
            >
              {type.name}
            </button>
          ))}
        </div>
        <div className="filter-group" style={{ marginTop: 10 }}>
          <button type="button" className={`filter-btn ${currentStatus === 'all' ? 'active' : ''}`} onClick={() => setCurrentStatus('all')}>
            All Status
          </button>
          <button type="button" className={`filter-btn ${currentStatus === 'available' ? 'active' : ''}`} onClick={() => setCurrentStatus('available')}>
            Available
          </button>
          <button type="button" className={`filter-btn ${currentStatus === 'reserved' ? 'active' : ''}`} onClick={() => setCurrentStatus('reserved')}>
            Reserved
          </button>
          <button type="button" className={`filter-btn ${currentStatus === 'occupied' ? 'active' : ''}`} onClick={() => setCurrentStatus('occupied')}>
            Occupied
          </button>
          <button type="button" className={`filter-btn ${currentStatus === 'cleaning' ? 'active' : ''}`} onClick={() => setCurrentStatus('cleaning')}>
            Cleaning
          </button>
          <button type="button" className={`filter-btn ${currentStatus === 'maintenance' ? 'active' : ''}`} onClick={() => setCurrentStatus('maintenance')}>
            Maintenance
          </button>
        </div>
      </div>

      <div className="room-grid">
        {filteredRooms.length === 0 ? (
          <div className="room-card empty" style={{ alignItems: 'center', justifyContent: 'center' }}>
            <p style={{ fontSize: 12, fontWeight: 600 }}>No rooms match the selected filters.</p>
          </div>
        ) : (
          filteredRooms.map((room) => (
            <div key={room.id} className={`room-card ${room.status}`}>
              <div style={{ fontSize: 10, color: 'var(--neon-blue)', fontWeight: 800 }}>ROOM</div>
              <h4 style={{ fontSize: 22, fontWeight: 800 }}>{room.number}</h4>
              <p style={{ fontSize: 11 }}>{room.status.toUpperCase()}</p>
              <p style={{ fontSize: 12, fontWeight: 600 }}>{formatCurrency(getPrice(room))}</p>
            </div>
          ))
        )}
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
              {loading ? (
                <tr>
                  <td colSpan={6}>Loading…</td>
                </tr>
              ) : filteredRooms.length === 0 ? (
                <tr>
                  <td colSpan={6}>No rooms match the selected filters.</td>
                </tr>
              ) : (
                filteredRooms.map((room) => (
                  <tr key={room.id}>
                    <td>
                      <strong>{room.number}</strong>
                    </td>
                    <td>Floor {room.floor}</td>
                    <td>{getType(room.typeId)?.name ?? room.typeId}</td>
                    <td>
                      <strong>{formatCurrency(getPrice(room))}</strong>
                      {room.baseRate > 0 && room.baseRate !== (getType(room.typeId)?.price ?? 0) && (
                        <span
                          style={{
                            fontSize: '10px',
                            marginLeft: '5px',
                            color: 'var(--neon-blue)',
                            fontWeight: 'bold',
                          }}
                        >
                          (Custom)
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`badge badge-${getStatusBadge(room.status)}`}>
                        {formatStatus(room.status)}
                      </span>
                    </td>
                    <td>
                      <button className="action-btn" type="button" onClick={() => openEdit(room)} title="Edit">
                        <i className="fas fa-pen" />
                      </button>
                      <button
                        className="action-btn"
                        type="button"
                        onClick={() => openAssignCleaning(room)}
                        title="Create cleaning task"
                      >
                        <i className="fas fa-broom" />
                      </button>
                      <button className="action-btn delete" type="button" onClick={() => handleDelete(room.id)} title="Delete">
                        <i className="fas fa-trash-can" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="modal-overlay" onClick={() => !saving && setModalOpen(false)}>
          <div className="modal-content card" onClick={(event) => event.stopPropagation()} style={{ maxWidth: 420 }}>
            <div className="card-header">
              <h3>{editingId ? 'Edit Room' : 'Add Room'}</h3>
              <button type="button" className="modal-close" onClick={() => !saving && setModalOpen(false)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSave} className="card-body">
              <div className="form-group">
                <label>Room Number</label>
                <input value={form.number} onChange={(event) => setForm((prev) => ({ ...prev, number: event.target.value }))} required />
              </div>
              <div className="form-group">
                <label>Floor</label>
                <input
                  type="number"
                  min={1}
                  value={form.floor}
                  onChange={(event) => setForm((prev) => ({ ...prev, floor: Number(event.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label>Type</label>
                <select value={form.typeId} onChange={(event) => handleTypeSelect(event.target.value)}>
                  <option value="" disabled>
                    Select room type
                  </option>
                  {roomTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name} — {formatCurrency(type.price)} / night
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Nightly Rate</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.baseRate}
                  onChange={(event) => setForm((prev) => ({ ...prev, baseRate: Number(event.target.value) }))}
                />
                {selectedType && (
                  <p style={{ fontSize: 11, marginTop: 6, color: 'var(--text-muted)' }}>
                    Default for {selectedType.name}: {selectedTypePrice}
                  </p>
                )}
              </div>
              {editingId && (
                <div className="form-group">
                  <label>Status</label>
                  <select value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value }))}>
                    <option value="available">Available</option>
                    <option value="reserved">Reserved</option>
                    <option value="occupied">Occupied</option>
                    <option value="cleaning">Cleaning</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>
              )}
              <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : 'Save'}
                </button>
                <button type="button" onClick={() => !saving && setModalOpen(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {assigningRoom && (
        <div className="modal-overlay" onClick={() => !assigningSaving && setAssigningRoom(null)}>
          <div
            className="modal-content card"
            onClick={(event) => event.stopPropagation()}
            style={{ maxWidth: 420 }}
          >
            <div className="card-header">
              <h3>Create Cleaning Task</h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => !assigningSaving && setAssigningRoom(null)}
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleCreateCleaningTask} className="card-body">
              <p style={{ marginTop: 0 }}>
                Assign cleaning for <strong>Room {assigningRoom.number}</strong>
              </p>
              <div className="form-group">
                <label htmlFor="adminCleaningType">Task type</label>
                <select
                  id="adminCleaningType"
                  value={assigningType}
                  onChange={(event) => setAssigningType(event.target.value)}
                >
                  <option value="checkout">Checkout (urgent)</option>
                  <option value="daily">Daily (normal)</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="adminCleaningNotes">Notes (optional)</label>
                <textarea
                  id="adminCleaningNotes"
                  rows={3}
                  value={assigningNotes}
                  onChange={(event) => setAssigningNotes(event.target.value)}
                  placeholder="Special instructions for housekeeping…"
                />
              </div>
              <div
                className="modal-actions"
                style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}
              >
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setAssigningRoom(null)}
                  disabled={assigningSaving}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={assigningSaving}>
                  {assigningSaving ? 'Creating…' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </>
  )
}

export default AdminRoomsPage
