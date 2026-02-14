import { useEffect, useMemo, useState } from 'react'
import { useDataRefresh } from '../hooks/useDataRefresh.js'
import { bookingsApi } from '../api/bookings.js'
import { guestsApi } from '../api/guests.js'
import { roomsApi } from '../api/rooms.js'
import { getStatusBadge } from '../utils/adminHelpers.js'
import {
  normalizeBooking,
  normalizeGuest,
  normalizeRoom,
  normalizeRoomType,
} from '../utils/dataNormalizers.js'

function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function AdminBookingsPage() {
  const [bookings, setBookings] = useState([])
  const [guests, setGuests] = useState([])
  const [rooms, setRooms] = useState([])
  const [roomTypes, setRoomTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [viewId, setViewId] = useState(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)
  const [statusUpdating, setStatusUpdating] = useState(null)
  const [actionError, setActionError] = useState('')
  const [deletingId, setDeletingId] = useState(null)
  const [deleteTargetId, setDeleteTargetId] = useState(null)
  const STATUS_FILTERS = ['all', 'pending', 'confirmed', 'checked-in', 'checked-out', 'cancelled']
  const CHECK_IN_WINDOW_HOURS = 12
  const CHECK_IN_WINDOW_HINT = `Check-in opens ${CHECK_IN_WINDOW_HOURS} hours before arrival`

  const getStatusLabel = (value) => {
    if (value === 'all') return 'All Bookings'
    return value
      .split('-')
      .map((token) => token.charAt(0).toUpperCase() + token.slice(1))
      .join(' ')
  }
  const emptyCreateForm = useMemo(
    () => ({
      guestId: '',
      roomId: '',
      checkIn: '',
      checkOut: '',
      adults: 1,
      children: 0,
      paidAmount: 0,
      specialRequests: '',
    }),
    []
  )
  const [createForm, setCreateForm] = useState(() => ({ ...emptyCreateForm }))

  const load = async () => {
    setLoading(true)
    try {
      const [bList, gList, rList, tList] = await Promise.all([
        bookingsApi.getBookings(),
        guestsApi.getGuests(),
        roomsApi.getRooms(),
        roomsApi.getRoomTypes(),
      ])
      const normalizedGuests = (Array.isArray(gList) ? gList : []).map(normalizeGuest)
      const normalizedRooms = (Array.isArray(rList) ? rList : []).map(normalizeRoom)
      const normalizedBookings = (Array.isArray(bList) ? bList : []).map(normalizeBooking)
      const normalizedTypes = (Array.isArray(tList) ? tList : []).map(normalizeRoomType)
      setGuests(normalizedGuests)
      setRooms(normalizedRooms)
      setBookings(normalizedBookings)
      setRoomTypes(normalizedTypes)
      setActionError('')
    } catch (_) { }
    finally {
      setLoading(false)
    }
  }

  // Use enhanced data refresh hook for real-time updates
  useDataRefresh(load, {
    interval: 30000, // 30 seconds
    enabled: true,
    refreshOnFocus: true,
    refreshOnVisibility: true,
  })

  useEffect(() => {
    load()
  }, [])

  const getGuest = (id) => guests.find((g) => g.id === id)
  const getRoom = (id) => rooms.find((r) => r.id === id)

  const deleteTarget = deleteTargetId
    ? bookings.find((booking) => String(booking.id) === String(deleteTargetId))
    : null
  const deleteGuest = deleteTarget ? getGuest(deleteTarget.guestId) : null
  const deleteRoom = deleteTarget ? getRoom(deleteTarget.roomId) : null

  const parseDateOnlyToLocalMidnight = (value) => {
    if (!value) return null

    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [year, month, day] = value.split('-').map(Number)
      return new Date(year, month - 1, day, 0, 0, 0)
    }

    const parsed = new Date(value)
    return Number.isNaN(parsed.getTime()) ? null : parsed
  }

  const isWithinCheckInWindow = (booking) => {
    const checkInDate = parseDateOnlyToLocalMidnight(booking.checkIn)
    if (!checkInDate) return true

    const windowStart = new Date(checkInDate.getTime() - CHECK_IN_WINDOW_HOURS * 60 * 60 * 1000)
    return Date.now() >= windowStart.getTime()
  }

  const computeBookingFinancials = (booking) => {
    if (!booking) {
      return { total: 0, paid: 0, nights: 0, rate: 0 }
    }

    const room = booking.roomId ? getRoom(booking.roomId) : null
    const roomType = room ? roomTypes.find((type) => type.id === room.typeId) : null
    const nightlyRate = room?.baseRate || roomType?.price || 0
    const checkInDate = parseDateOnlyToLocalMidnight(booking.checkIn)
    const checkOutDate = parseDateOnlyToLocalMidnight(booking.checkOut)
    const nightsRaw = checkInDate && checkOutDate ? Math.ceil((checkOutDate - checkInDate) / 86400000) : 0
    const nights = Number.isFinite(nightsRaw) && nightsRaw > 0 ? nightsRaw : 0
    const fallbackTotal = nights > 0 ? nightlyRate * nights : 0
    const resolvedTotal = booking.totalAmount > 0 ? booking.totalAmount : fallbackTotal

    const paidAmount = Number(booking.paidAmount ?? 0)

    return {
      total: Number.isFinite(resolvedTotal) ? resolvedTotal : 0,
      paid: Number.isFinite(paidAmount) ? paidAmount : 0,
      nights,
      rate: nightlyRate,
    }
  }

  const isCheckInStatusEligible = (status) => ['confirmed', 'pending'].includes(status)
  const canCancel = (status) => ['confirmed', 'pending'].includes(status)
  const isUpdatingStatus = (id) => String(statusUpdating?.id) === String(id)
  const isDeleting = (id) => String(deletingId) === String(id)

  const filteredBookings = useMemo(() => {
    const normalizedFilter = statusFilter === 'all' ? 'all' : statusFilter.toLowerCase()
    const query = search.trim().toLowerCase()

    return bookings.filter((booking) => {
      const guest = getGuest(booking.guestId)
      const bookingStatus = booking.status?.toLowerCase() ?? 'pending'

      const matchesStatus =
        normalizedFilter === 'all' ||
        bookingStatus === normalizedFilter

      if (!matchesStatus) {
        return false
      }

      if (!query) {
        return true
      }

      const room = getRoom(booking.roomId)
      const roomMatch = room?.number ? room.number.toLowerCase().includes(query) : false
      const guestMatch = guest?.name ? guest.name.toLowerCase().includes(query) : false
      const idMatch = String(booking.id).toLowerCase().includes(query)

      return idMatch || guestMatch || roomMatch
    })
  }, [bookings, guests, rooms, statusFilter, search])

  const totalBookings = bookings.length
  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed').length
  const viewingBooking = viewId
    ? bookings.find((booking) => String(booking.id) === String(viewId))
    : null
  const viewingGuest = viewingBooking ? getGuest(viewingBooking.guestId) : null
  const viewingRoom = viewingBooking ? getRoom(viewingBooking.roomId) : null
  const viewingFinancials = computeBookingFinancials(viewingBooking)
  const viewingCheckInEligible = viewingBooking ? isCheckInStatusEligible(viewingBooking.status) : false
  const viewingWithinCheckInWindow = viewingCheckInEligible && viewingBooking ? isWithinCheckInWindow(viewingBooking) : false
  const availableRooms = useMemo(() => {
    if (!createForm.checkIn || !createForm.checkOut) {
      return []
    }

    const requestedIn = new Date(createForm.checkIn)
    const requestedOut = new Date(createForm.checkOut)
    if (Number.isNaN(requestedIn.getTime()) || Number.isNaN(requestedOut.getTime())) {
      return []
    }

    const hasOverlap = (roomId) =>
      bookings.some((booking) => {
        const status = (booking.status ?? '').toString().toLowerCase()
        if (status === 'cancelled' || status === 'checked-out') return false
        if (String(booking.roomId) !== String(roomId)) return false

        const existingIn = new Date(booking.checkIn)
        const existingOut = new Date(booking.checkOut)
        if (Number.isNaN(existingIn.getTime()) || Number.isNaN(existingOut.getTime())) return false

        return requestedIn < existingOut && requestedOut > existingIn
      })

    return rooms.filter((room) => {
      const status = (room.status ?? '').toString().toLowerCase()
      if (status === 'maintenance') return false
      return !hasOverlap(room.id)
    })
  }, [rooms, bookings, createForm.checkIn, createForm.checkOut])
  const selectedRoom = createForm.roomId ? rooms.find((room) => room.id === createForm.roomId) : null
  const selectedGuest = createForm.guestId ? guests.find((guest) => guest.id === createForm.guestId) : null
  const selectedType = selectedRoom ? roomTypes.find((type) => type.id === selectedRoom.typeId) : null
  const nightlyRate = selectedType?.price ?? selectedRoom?.baseRate ?? 0
  const nights = createForm.checkIn && createForm.checkOut
    ? Math.max(0, Math.ceil((new Date(createForm.checkOut) - new Date(createForm.checkIn)) / 86400000))
    : 0
  const totalAmount = nights > 0 ? Number((nightlyRate * nights).toFixed(2)) : 0

  const openCreateModal = () => {
    setCreateError('')
    setCreateForm(() => ({ ...emptyCreateForm }))
    setCreateOpen(true)
  }

  const closeCreateModal = () => {
    if (!creating) {
      setCreateOpen(false)
    }
  }

  // Get today's date in YYYY-MM-DD format for min date
  const getTodayDate = () => {
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, '0')
    const day = String(today.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  // Get minimum check-out date (check-in + 1 day)
  const getMinCheckOutDate = () => {
    if (!createForm.checkIn) return getTodayDate()
    const checkInDate = new Date(createForm.checkIn)
    if (Number.isNaN(checkInDate.getTime())) return getTodayDate()
    const nextDay = new Date(checkInDate)
    nextDay.setDate(nextDay.getDate() + 1)
    const year = nextDay.getFullYear()
    const month = String(nextDay.getMonth() + 1).padStart(2, '0')
    const day = String(nextDay.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const handleCreateChange = (field) => (event) => {
    const value = event.target.value
    setCreateForm((prev) => {
      const updated = { ...prev, [field]: value }
      // If check-in changed and check-out is invalid, clear check-out
      if (field === 'checkIn' && updated.checkOut) {
        const checkInDate = new Date(value)
        const checkOutDate = new Date(updated.checkOut)
        if (!Number.isNaN(checkInDate.getTime()) && !Number.isNaN(checkOutDate.getTime()) && checkOutDate <= checkInDate) {
          updated.checkOut = ''
        }
      }
      return updated
    })
  }

  const handleCreateBooking = async (event) => {
    event.preventDefault()
    if (!createForm.guestId || !createForm.roomId || !createForm.checkIn || !createForm.checkOut) {
      setCreateError('Please complete all required fields.')
      return
    }

    // Validate date range
    const checkInDate = new Date(createForm.checkIn)
    const checkOutDate = new Date(createForm.checkOut)
    if (checkOutDate <= checkInDate) {
      setCreateError('Check-out date must be after check-in date.')
      return
    }
    // Validate dates are not in the past
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (checkInDate < today) {
      setCreateError('Check-in date cannot be in the past.')
      return
    }

    const payload = {
      guestId: createForm.guestId,
      roomId: createForm.roomId,
      checkInDate: createForm.checkIn,
      checkOutDate: createForm.checkOut,
      adults: Number(createForm.adults || 1),
      children: Number(createForm.children || 0),
      totalAmount,
      paidAmount: Number(createForm.paidAmount || 0),
      specialRequests: createForm.specialRequests.trim(),
    }

    setCreating(true)
    setCreateError('')
    try {
      await bookingsApi.createBooking(payload)
      setCreateForm(() => ({ ...emptyCreateForm }))
      setCreateOpen(false)
      await load()
    } catch (error) {
      console.error('Failed to create reservation', error)
      setCreateError(error?.message ?? 'Unable to create reservation')
    } finally {
      setCreating(false)
    }
  }

  const handleStatusChange = async (bookingId, nextStatus) => {
    setActionError('')
    setStatusUpdating({ id: bookingId, status: nextStatus })
    const targetBooking = bookings.find((booking) => String(booking.id) === String(bookingId))
    try {
      await bookingsApi.updateBookingStatus(bookingId, nextStatus)
      setBookings((prev) =>
        prev.map((booking) =>
          String(booking.id) === String(bookingId)
            ? { ...booking, status: nextStatus }
            : booking
        )
      )

      if (nextStatus === 'checked-in' && targetBooking?.roomId) {
        setRooms((prev) =>
          prev.map((room) =>
            room.id === targetBooking.roomId
              ? { ...room, status: 'occupied' }
              : room
          )
        )
      }
    } catch (error) {
      console.error('Failed to update booking status', error)
      setActionError(error?.message ?? 'Unable to update booking status')
    } finally {
      setStatusUpdating(null)
    }
  }

  const handleDeleteBooking = async (bookingId) => {
    setActionError('')
    setDeletingId(bookingId)
    try {
      await bookingsApi.deleteBooking(bookingId)
      setBookings((prev) => prev.filter((booking) => String(booking.id) !== String(bookingId)))
      if (String(viewId) === String(bookingId)) {
        setViewId(null)
      }
      if (String(deleteTargetId) === String(bookingId)) {
        setDeleteTargetId(null)
      }
    } catch (error) {
      console.error('Failed to delete booking', error)
      setActionError(error?.message ?? 'Unable to delete booking')
    } finally {
      setDeletingId(null)
    }
  }

  const openDeleteModal = (bookingId) => {
    setActionError('')
    setDeleteTargetId(bookingId)
  }

  const closeDeleteModal = () => {
    if (!deletingId) {
      setDeleteTargetId(null)
    }
  }

  return (
    <>
      <header className="header">
        <div className="header-left">
          <h1>Bookings Management</h1>
          <p>Track, confirm, and manage guest reservations</p>
        </div>
        <div className="header-right">
          <div className="search-wrapper">
            <i className="fas fa-search" />
            <input
              type="text"
              placeholder="Search by name or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            className="btn-primary"
            type="button"
            onClick={openCreateModal}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
          >
            + New Reservation
          </button>
        </div>
      </header>

      <div className="stats-grid" style={{ marginBottom: 30 }}>
        <div className="stat-card">
          <h3>{loading ? '…' : totalBookings}</h3>
          <p>Total Bookings</p>
        </div>
        <div className="stat-card">
          <h3>{confirmedBookings}</h3>
          <p>Confirmed</p>
        </div>
      </div>

      <div className="controls-container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                className={`filter-btn ${statusFilter === status ? 'active' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                {getStatusLabel(status)}
              </button>
            ))}
          </div>
        </div>
        {actionError && (
          <p style={{ color: 'var(--accent-pink)', fontSize: 13, marginTop: 10 }}>{actionError}</p>
        )}
      </div>

      <div className="table-container" style={{ background: 'var(--card-glass)', padding: 20, borderRadius: 20, border: '1px solid rgba(255,255,255,0.05)', marginTop: 25 }}>
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Guest Details</th>
                <th>Room &amp; Floor</th>
                <th>Stay Duration</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6}>Loading…</td></tr>
              ) : (
                filteredBookings.map((b) => {
                  const guest = getGuest(b.guestId)
                  const room = getRoom(b.roomId)
                  const bookingBusy = isUpdatingStatus(b.id) || isDeleting(b.id)
                  const checkInEligible = isCheckInStatusEligible(b.status)
                  const withinCheckInWindow = checkInEligible ? isWithinCheckInWindow(b) : false
                  return (
                    <tr key={b.id}>
                      <td>#{b.id}</td>
                      <td>
                        <strong>{guest?.name}</strong>
                        <br />
                        <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>{guest?.email}</span>
                      </td>
                      <td>Room {room?.number ?? b.roomId} (Floor {room?.floor ?? '—'})</td>
                      <td>
                        {formatDate(b.checkIn)} - {formatDate(b.checkOut)}
                      </td>
                      <td><span className={`badge badge-${getStatusBadge(b.status)}`}>{b.status}</span></td>
                      <td style={{ textAlign: 'right' }}>
                        {checkInEligible && (
                          <button
                            className="action-btn"
                            type="button"
                            title={withinCheckInWindow ? 'Check in' : CHECK_IN_WINDOW_HINT}
                            disabled={bookingBusy || !withinCheckInWindow}
                            onClick={() => handleStatusChange(b.id, 'checked-in')}
                          >
                            <i className="fas fa-door-open" />
                          </button>
                        )}
                        {canCancel(b.status) && (
                          <button
                            className="action-btn"
                            type="button"
                            title="Cancel booking"
                            disabled={bookingBusy}
                            onClick={() => handleStatusChange(b.id, 'cancelled')}
                          >
                            <i className="fas fa-ban" />
                          </button>
                        )}
                        <button
                          className="action-btn"
                          type="button"
                          title="Delete booking"
                          disabled={bookingBusy}
                          onClick={() => openDeleteModal(String(b.id))}
                          style={{ color: 'var(--accent-pink)' }}
                        >
                          <i className="fas fa-trash" />
                        </button>
                        <button className="action-btn" type="button" onClick={() => setViewId(String(b.id))} title="View">
                          <i className="fas fa-eye" />
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {createOpen && (
        <div className="modal-overlay" onClick={closeCreateModal}>
          <div className="modal-content card" onClick={(event) => event.stopPropagation()} style={{ maxWidth: 820 }}>
            <div className="card-header">
              <h3>New Reservation</h3>
              <button type="button" className="modal-close" onClick={closeCreateModal}>
                &times;
              </button>
            </div>
            <form
              className="card-body"
              onSubmit={handleCreateBooking}
              style={{ display: 'grid', gap: 20 }}
            >
              {createError && <p style={{ color: 'var(--accent-pink)', fontSize: 13 }}>{createError}</p>}
              <div
                style={{
                  display: 'grid',
                  gap: 20,
                  gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)',
                }}
              >
                <div style={{ display: 'grid', gap: 16 }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Guest</label>
                    <select
                      value={createForm.guestId}
                      onChange={handleCreateChange('guestId')}
                      style={{
                        width: '100%',
                        padding: 10,
                        borderRadius: 10,
                        border: '1px solid var(--border-input)',
                        background: 'var(--surface-input)',
                        color: 'var(--text-white)',
                      }}
                    >
                      <option value="">— Select Guest —</option>
                      {guests.map((guest) => (
                        <option key={guest.id} value={guest.id}>
                          {guest.name}{guest.email ? ` — ${guest.email}` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Check-in Date</label>
                      <input
                        type="date"
                        min={getTodayDate()}
                        value={createForm.checkIn}
                        onChange={handleCreateChange('checkIn')}
                        style={{
                          width: '100%',
                          padding: 10,
                          borderRadius: 10,
                          border: '1px solid var(--border-input)',
                          background: 'var(--surface-input)',
                          color: 'var(--text-white)',
                        }}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Check-out Date</label>
                      <input
                        type="date"
                        min={getMinCheckOutDate()}
                        value={createForm.checkOut}
                        onChange={handleCreateChange('checkOut')}
                        style={{
                          width: '100%',
                          padding: 10,
                          borderRadius: 10,
                          border: '1px solid var(--border-input)',
                          background: 'var(--surface-input)',
                          color: 'var(--text-white)',
                        }}
                      />
                      {createForm.checkIn && createForm.checkOut && new Date(createForm.checkOut) <= new Date(createForm.checkIn) && (
                        <p style={{ color: 'var(--neon-red)', fontSize: 12, marginTop: 5, marginBottom: 0 }}>
                          Check-out must be after check-in date.
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Room</label>
                    <select
                      value={createForm.roomId}
                      onChange={handleCreateChange('roomId')}
                      style={{
                        width: '100%',
                        padding: 10,
                        borderRadius: 10,
                        border: '1px solid var(--border-input)',
                        background: 'var(--surface-input)',
                        color: 'var(--text-white)',
                      }}
                    >
                      <option value="">— Select Room —</option>
                      {availableRooms.map((room) => {
                        const type = roomTypes.find((t) => t.id === room.typeId)
                        const rate = type?.price ?? room.baseRate
                        return (
                          <option key={room.id} value={room.id}>
                            Room {room.number} – {type?.name ?? 'Room'} (${rate.toFixed(2)}/night)
                          </option>
                        )
                      })}
                    </select>
                  </div>
                  <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Adults</label>
                      <input
                        type="number"
                        min={1}
                        value={createForm.adults}
                        onChange={handleCreateChange('adults')}
                        style={{
                          width: '100%',
                          padding: 10,
                          borderRadius: 10,
                          border: '1px solid var(--border-input)',
                          background: 'var(--surface-input)',
                          color: 'var(--text-white)',
                        }}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Children</label>
                      <input
                        type="number"
                        min={0}
                        value={createForm.children}
                        onChange={handleCreateChange('children')}
                        style={{
                          width: '100%',
                          padding: 10,
                          borderRadius: 10,
                          border: '1px solid var(--border-input)',
                          background: 'var(--surface-input)',
                          color: 'var(--text-white)',
                        }}
                      />
                    </div>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Advance payment ($)</label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={createForm.paidAmount}
                      onChange={handleCreateChange('paidAmount')}
                      style={{
                        width: '100%',
                        padding: 10,
                        borderRadius: 10,
                        border: '1px solid var(--border-input)',
                        background: 'var(--surface-input)',
                        color: 'var(--text-white)',
                      }}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Special Requests</label>
                    <textarea
                      rows={3}
                      value={createForm.specialRequests}
                      onChange={handleCreateChange('specialRequests')}
                      placeholder="Any special requests..."
                      style={{
                        width: '100%',
                        padding: 10,
                        borderRadius: 10,
                        border: '1px solid var(--border-input)',
                        background: 'var(--surface-input)',
                        color: 'var(--text-white)',
                      }}
                    />
                  </div>
                </div>
                <div className="card" style={{ background: 'var(--surface-input)', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <div className="card-header">
                    <h3>Booking Summary</h3>
                  </div>
                  <div className="card-body" style={{ display: 'grid', gap: 14 }}>
                    <div style={{ padding: 12, background: 'rgba(255,255,255,0.08)', borderRadius: 8, display: 'grid', gap: 4 }}>
                      <span style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.6, color: 'var(--text-dim)' }}>Guest</span>
                      <strong>{selectedGuest?.name ?? '—'}</strong>
                      <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>{selectedGuest?.email ?? 'No email on file'}</span>
                      {selectedGuest?.phone && (
                        <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>{selectedGuest.phone}</span>
                      )}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: 10, background: 'rgba(255,255,255,0.05)', borderRadius: 8 }}>
                      <span>Room</span>
                      <strong>{selectedRoom ? `Room ${selectedRoom.number}` : '–'}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: 10, background: 'rgba(255,255,255,0.05)', borderRadius: 8 }}>
                      <span>Room Type</span>
                      <strong>{selectedType?.name ?? '–'}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: 10, background: 'rgba(255,255,255,0.05)', borderRadius: 8 }}>
                      <span>Price/Night</span>
                      <strong>{nightlyRate ? `$${nightlyRate.toFixed(2)}` : '–'}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: 10, background: 'rgba(255,255,255,0.05)', borderRadius: 8 }}>
                      <span>Nights</span>
                      <strong>{nights}</strong>
                    </div>
                    <hr style={{ borderColor: 'var(--border-subtle)' }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: 15, background: 'var(--neon-blue)', color: '#fff', borderRadius: 8 }}>
                      <span style={{ fontSize: 18 }}>Total Amount</span>
                      <strong style={{ fontSize: 24 }}>${totalAmount.toFixed(2)}</strong>
                    </div>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn-primary" type="submit" disabled={creating} style={{ flex: 1 }}>
                  {creating ? 'Saving…' : 'Save Reservation'}
                </button>
                <button type="button" onClick={closeCreateModal} disabled={creating} style={{ flex: 1 }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="modal-overlay" onClick={closeDeleteModal}>
          <div
            className="modal-content card"
            onClick={(event) => event.stopPropagation()}
            style={{ maxWidth: 440 }}
          >
            <div className="card-header">
              <h3>Delete Booking</h3>
              <button
                type="button"
                className="modal-close"
                onClick={closeDeleteModal}
                disabled={Boolean(deletingId)}
              >
                &times;
              </button>
            </div>
            <div className="card-body" style={{ display: 'grid', gap: 14 }}>
              <p>Are you sure you want to delete booking #{deleteTarget.id}? This action cannot be undone.</p>
              <div><strong>Guest:</strong> {deleteGuest?.name ?? '—'}</div>
              <div><strong>Email:</strong> {deleteGuest?.email ?? '—'}</div>
              <div><strong>Room:</strong> {deleteRoom ? `Room ${deleteRoom.number}` : deleteTarget.roomId}</div>
              <div><strong>Stay:</strong> {formatDate(deleteTarget.checkIn)} - {formatDate(deleteTarget.checkOut)}</div>
              <div><strong>Status:</strong> {deleteTarget.status}</div>
              {actionError && (
                <p style={{ color: 'var(--accent-pink)', fontSize: 13 }}>{actionError}</p>
              )}
              <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => handleDeleteBooking(deleteTarget.id)}
                  className="btn-danger"
                  disabled={Boolean(deletingId)}
                >
                  {isDeleting(deleteTarget.id) ? 'Deleting…' : 'Delete Booking'}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={closeDeleteModal}
                  disabled={Boolean(deletingId)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {viewId && viewingBooking && (
        <div className="modal-overlay" onClick={() => setViewId(null)}>
          <div className="modal-content card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <div className="card-header">
              <h3>Booking #{viewingBooking.id}</h3>
              <button type="button" className="modal-close" onClick={() => setViewId(null)} aria-label="Close">&times;</button>
            </div>
            <div className="card-body" style={{ display: 'grid', gap: 12 }}>
              <div><strong>Guest:</strong> {viewingGuest?.name ?? '—'}</div>
              <div><strong>Room:</strong> {viewingRoom?.number ?? '—'}</div>
              <div><strong>Check-in:</strong> {formatDate(viewingBooking.checkIn)}</div>
              <div><strong>Check-out:</strong> {formatDate(viewingBooking.checkOut)}</div>
              <div><strong>Guests:</strong> {viewingBooking.adults ?? 0} Adults, {viewingBooking.children ?? 0} Children</div>
              <div><strong>Total:</strong> ${viewingFinancials.total.toFixed(2)}</div>
              <div><strong>Paid:</strong> ${viewingFinancials.paid.toFixed(2)}</div>
              <div><strong>Status:</strong> <span className={`badge badge-${getStatusBadge(viewingBooking.status)}`}>{viewingBooking.status}</span></div>
              {viewingBooking.specialRequests && <div><strong>Requests:</strong> {viewingBooking.specialRequests}</div>}
              <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn-primary" onClick={() => setViewId(null)}>
                  Close
                </button>
                {viewingCheckInEligible && (
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={
                      isUpdatingStatus(viewingBooking.id) ||
                      isDeleting(viewingBooking.id) ||
                      !viewingWithinCheckInWindow
                    }
                    onClick={() => handleStatusChange(viewingBooking.id, 'checked-in')}
                  >
                    {isUpdatingStatus(viewingBooking.id) && statusUpdating?.status === 'checked-in'
                      ? 'Updating…'
                      : viewingWithinCheckInWindow
                        ? 'Mark Checked-In'
                        : 'Check-In Not Open'}
                  </button>
                )}
                {canCancel(viewingBooking.status) && (
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ background: 'var(--neon-red)' }}
                    disabled={isUpdatingStatus(viewingBooking.id) || isDeleting(viewingBooking.id)}
                    onClick={() => handleStatusChange(viewingBooking.id, 'cancelled')}
                  >
                    {isUpdatingStatus(viewingBooking.id) && statusUpdating?.status === 'cancelled' ? 'Updating…' : 'Cancel Booking'}
                  </button>
                )}
                <button
                  type="button"
                  className="btn-danger"
                  disabled={isDeleting(viewingBooking.id) || isUpdatingStatus(viewingBooking.id)}
                  onClick={() => {
                    setViewId(null)
                    openDeleteModal(String(viewingBooking.id))
                  }}
                >
                  Delete
                </button>
              </div>
              {!viewingWithinCheckInWindow && viewingCheckInEligible && (
                <p style={{ fontSize: 12, color: 'var(--text-dim)' }}>{CHECK_IN_WINDOW_HINT}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default AdminBookingsPage
