import { useEffect, useMemo, useState } from 'react'
import { roomsApi } from '../api/rooms.js'
import { bookingsApi } from '../api/bookings.js'
import { tasksApi } from '../api/tasks.js'
import { getStatusBadge } from '../utils/adminHelpers.js'
import { normalizeBooking, normalizeRoom, normalizeRoomType } from '../utils/dataNormalizers.js'
import { useDataRefresh } from '../hooks/useDataRefresh.js'

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'available', label: 'Available' },
  { value: 'reserved', label: 'Reserved' },
  { value: 'occupied', label: 'Occupied' },
  { value: 'cleaning', label: 'Cleaning' },
  { value: 'maintenance', label: 'Maintenance' },
]

function ReceptionRoomsPage() {
  const [rooms, setRooms] = useState([])
  const [roomTypes, setRoomTypes] = useState([])
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, '0')
    const day = String(today.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  })
  const [assigningRoom, setAssigningRoom] = useState(null)
  const [assigningSaving, setAssigningSaving] = useState(false)
  const [assigningType, setAssigningType] = useState('checkout')
  const [assigningNotes, setAssigningNotes] = useState('')
  const [notification, setNotification] = useState(null)

  const loadData = async () => {
    try {
      const [rList, tList, bList] = await Promise.all([
        roomsApi.getRooms(),
        roomsApi.getRoomTypes(),
        bookingsApi.getBookings(),
      ])
      const safeRooms = Array.isArray(rList) ? rList : []
      const safeTypes = Array.isArray(tList) ? tList : []
      const safeBookings = Array.isArray(bList) ? bList : []
      setRooms(safeRooms.map(normalizeRoom))
      setRoomTypes(safeTypes.map(normalizeRoomType))
      setBookings(safeBookings.map(normalizeBooking))
    } catch (_) { }
    finally {
      setLoading(false)
    }
  }

  // Use enhanced data refresh hook for real-time updates
  useDataRefresh(loadData, {
    interval: 30000, // 30 seconds
    enabled: true,
    refreshOnFocus: true,
    refreshOnVisibility: true,
  })

  useEffect(() => {
    loadData()
  }, [])

  const getRoomType = (typeId) => roomTypes.find((t) => String(t.id) === String(typeId))

  const toDateKey = (value) => {
    if (!value) return ''
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return ''
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
  }

  const derivedRooms = useMemo(() => {
    const dateKey = toDateKey(selectedDate)
    if (!dateKey) return rooms

    return rooms.map((room) => {
      const baseStatus = (room.status ?? '').toString().toLowerCase()

      // Physical maintenance always wins for any date
      if (baseStatus === 'maintenance') {
        return { ...room, derivedStatus: 'maintenance' }
      }

      // For non-maintenance rooms, start from "available" for the selected day
      // and derive occupied/reserved/cleaning purely from reservations.
      let statusForDay = 'available'

      bookings.forEach((booking) => {
        if (String(booking.roomId) !== String(room.id)) return

        const bookingStatus = (booking.status ?? '').toString().toLowerCase()
        // Skip cancelled and checked-out bookings (they don't affect room status)
        if (bookingStatus === 'cancelled' || bookingStatus === 'checked-out') return

        const inKey = toDateKey(booking.checkIn)
        const outKey = toDateKey(booking.checkOut)
        if (!inKey || !outKey) return

        // Nights between check-in (inclusive) and check-out (exclusive)
        if (dateKey >= inKey && dateKey < outKey) {
          if (bookingStatus === 'checked-in') {
            statusForDay = 'occupied'
          } else if (bookingStatus === 'pending' || bookingStatus === 'confirmed') {
            // Only show as reserved if booking is pending or confirmed (active)
            statusForDay = 'reserved'
          }
        } else if (dateKey === outKey && bookingStatus === 'checked-out') {
          // Checkout day after departure – treat as cleaning
          statusForDay = 'cleaning'
        }
      })

      return { ...room, derivedStatus: statusForDay }
    })
  }, [rooms, bookings, selectedDate])

  const statusCounts = useMemo(() => {
    const counts = { all: rooms.length }
    STATUS_FILTERS.forEach((filter) => {
      if (filter.value !== 'all') counts[filter.value] = 0
    })
    derivedRooms.forEach((room) => {
      const normalized = (room.derivedStatus ?? 'available').toLowerCase()
      counts[normalized] = (counts[normalized] ?? 0) + 1
    })
    return counts
  }, [derivedRooms, rooms.length])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return derivedRooms.filter((room) => {
      const normalizedStatus = (room.derivedStatus ?? '').toLowerCase()
      const matchesStatus = statusFilter === 'all' || normalizedStatus === statusFilter
      const matchesSearch = !query || String(room.number).toLowerCase().includes(query)
      return matchesStatus && matchesSearch
    })
  }, [derivedRooms, statusFilter, search])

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
      await loadData()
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
      <div className="header">
        <div className="header-left">
          <h1>Room Availability</h1>
          <p>View room status and availability for a specific day</p>
        </div>
        <div className="header-right">
          <div className="search-wrapper" style={{ marginRight: 12 }}>
            <i className="fas fa-calendar" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{ marginLeft: 8 }}
            />
          </div>
          <div className="search-wrapper">
            <i className="fas fa-search" />
            <input type="text" placeholder="Search room #..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            className={`filter-btn ${statusFilter === filter.value ? 'active' : ''}`}
            onClick={() => setStatusFilter(filter.value)}
          >
            {filter.label}
            <span style={{ marginLeft: 6, fontSize: 12, color: 'var(--text-dim)' }}>
              {statusCounts[filter.value] ?? 0}
            </span>
          </button>
        ))}
      </div>

      <div className="room-grid">
        {loading ? (
          <p style={{ color: 'var(--text-dim)' }}>Loading…</p>
        ) : filtered.length === 0 ? (
          <p style={{ color: 'var(--text-dim)' }}>No rooms match the current filters.</p>
        ) : (
          filtered.map((room) => {
            const type = getRoomType(room.typeId)
            const nightlyRate = type?.price ?? room.baseRate ?? 0
            const status = room.derivedStatus ?? room.status
            return (
              <div key={room.id} className={`room-card ${status ?? 'available'}`}>
                <h4 style={{ marginBottom: 4 }}>Room {room.number || '—'}</h4>
                <p style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 8 }}>
                  {type?.name ?? '—'} · ${nightlyRate}/night
                </p>
                <span className={`badge badge-${getStatusBadge(status)}`}>
                  {(status ?? 'available').replace(/\b\w/g, (c) => c.toUpperCase())}
                </span>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ marginTop: 10, width: '100%' }}
                  onClick={() => openAssignCleaning(room)}
                >
                  <i className="fas fa-broom" /> Cleaning Task
                </button>
              </div>
            )
          })
        )}
      </div>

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
                <label htmlFor="receptionCleaningType">Task type</label>
                <select
                  id="receptionCleaningType"
                  value={assigningType}
                  onChange={(event) => setAssigningType(event.target.value)}
                >
                  <option value="checkout">Checkout (urgent)</option>
                  <option value="daily">Daily (normal)</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="receptionCleaningNotes">Notes (optional)</label>
                <textarea
                  id="receptionCleaningNotes"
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

export default ReceptionRoomsPage
