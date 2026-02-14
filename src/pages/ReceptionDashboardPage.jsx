import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { roomsApi } from '../api/rooms.js'
import { bookingsApi } from '../api/bookings.js'
import { guestsApi } from '../api/guests.js'
import { getStatusBadge } from '../utils/adminHelpers.js'
import {
  normalizeBooking,
  normalizeRoom,
  normalizeRoomType,
} from '../utils/dataNormalizers.js'

const REFRESH_INTERVAL_MS = 60000

const pad2 = (value) => String(value).padStart(2, '0')
const getLocalDateKey = (raw = new Date()) => {
  const date = raw instanceof Date ? raw : new Date(raw)
  if (Number.isNaN(date.getTime())) {
    return typeof raw === 'string' ? raw.slice(0, 10) : ''
  }
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

const toDateKey = (value) => {
  if (!value) return ''
  return getLocalDateKey(value)
}

function ReceptionDashboardPage() {
  const todayKey = getLocalDateKey()
  const [rooms, setRooms] = useState([])
  const [bookings, setBookings] = useState([])
  const [guests, setGuests] = useState([])
  const [roomTypes, setRoomTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)

  const load = useCallback(async ({ background = false, quiet = false } = {}) => {
    if (background) {
      if (!quiet) {
        setRefreshing(true)
      }
    } else {
      setLoading(true)
    }

    try {
      const [rList, bList, gList, tList] = await Promise.all([
        roomsApi.getRooms(),
        bookingsApi.getBookings(),
        guestsApi.getGuests(),
        roomsApi.getRoomTypes(),
      ])
      setRooms((Array.isArray(rList) ? rList : []).map(normalizeRoom))
      setBookings((Array.isArray(bList) ? bList : []).map(normalizeBooking))
      setGuests(Array.isArray(gList) ? gList : [])
      setRoomTypes((Array.isArray(tList) ? tList : []).map(normalizeRoomType))
      setLastUpdated(new Date())
    } catch (_) {}
    finally {
      if (background) {
        if (!quiet) {
          setRefreshing(false)
        }
      } else {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    const intervalId = setInterval(() => {
      load({ background: true, quiet: true })
    }, REFRESH_INTERVAL_MS)
    return () => clearInterval(intervalId)
  }, [load])

  const getGuest = (id) => guests.find((g) => g.id === id)
  const getRoom = (id) => rooms.find((r) => r.id === id)
  const getRoomType = (typeId) => roomTypes.find((t) => t.id === typeId)

  const todayArrivals = useMemo(
    () =>
      bookings.filter((b) => {
        const dateMatches = toDateKey(b.checkIn) === todayKey
        const status = (b.status ?? '').toLowerCase()
        return dateMatches && ['confirmed', 'pending'].includes(status)
      }),
    [bookings, todayKey]
  )
  const todayDepartures = useMemo(
    () =>
      bookings.filter((b) => {
        const dateMatches = toDateKey(b.checkOut) === todayKey
        const status = (b.status ?? '').toLowerCase()
        return dateMatches && ['checked-in', 'confirmed'].includes(status)
      }),
    [bookings, todayKey]
  )
  const availableCount = rooms.filter((r) => (r.status ?? '').toLowerCase() === 'available').length
  const occupiedCount = rooms.filter((r) => (r.status ?? '').toLowerCase() === 'occupied').length
  const reservedCount = rooms.filter((r) => (r.status ?? '').toLowerCase() === 'reserved').length
  const totalRooms = rooms.length
  const occupancyRate = totalRooms ? Math.round((occupiedCount / totalRooms) * 100) : 0
  const lastUpdatedLabel = lastUpdated
    ? lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '—'
  const handleManualRefresh = useCallback(() => {
    load({ background: true })
  }, [load])

  return (
    <>
      <div className="header">
        <div className="header-left">
          <h1>Dashboard</h1>
          <p>Welcome back! Here&apos;s today&apos;s overview.</p>
        </div>
        <div className="header-right" style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ textAlign: 'right' }}>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-dim)' }}>Last sync &middot; {lastUpdatedLabel}</p>
            <p style={{ margin: 0, fontSize: 11, color: 'var(--text-dim)' }}>Auto-refreshes every {Math.round(REFRESH_INTERVAL_MS / 1000)}s</p>
          </div>
          <button
            type="button"
            className="btn-primary"
            onClick={handleManualRefresh}
            disabled={refreshing}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
          >
            <i className={`fas fa-sync${refreshing ? ' fa-spin' : ''}`} />
            {refreshing ? 'Refreshing' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon cyan">
            <i className="fas fa-sign-in-alt" />
          </div>
          <div className="stat-info">
            <h3>{loading ? '…' : todayArrivals.length}</h3>
            <p>Today&apos;s Arrivals</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange">
            <i className="fas fa-sign-out-alt" />
          </div>
          <div className="stat-info">
            <h3>{loading ? '…' : todayDepartures.length}</h3>
            <p>Today&apos;s Departures</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">
            <i className="fas fa-door-open" />
          </div>
          <div className="stat-info">
            <h3>{loading ? '…' : availableCount}</h3>
            <p>Available Rooms</p>
            <small style={{ color: 'var(--text-dim)' }}>of {totalRooms || '—'}</small>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple">
            <i className="fas fa-bookmark" />
          </div>
          <div className="stat-info">
            <h3>{loading ? '…' : reservedCount}</h3>
            <p>Reserved Rooms</p>
            <small style={{ color: 'var(--text-dim)' }}>holding for arrivals</small>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon red">
            <i className="fas fa-bed" />
          </div>
          <div className="stat-info">
            <h3>{loading ? '…' : occupiedCount}</h3>
            <p>Occupied Rooms</p>
            <small style={{ color: 'var(--text-dim)' }}>{loading ? '—' : `${occupancyRate}% occupancy`}</small>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Quick Actions</h3>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', gap: 15, flexWrap: 'wrap' }}>
            <Link to="/reception/bookings" className="btn-primary" style={{ padding: '10px 20px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <i className="fas fa-plus" /> New Booking
            </Link>
            <Link to="/reception/checkin" className="btn-primary" style={{ padding: '10px 20px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <i className="fas fa-sign-in-alt" /> Check-In Guest
            </Link>
            <Link to="/reception/checkout" className="btn-primary" style={{ padding: '10px 20px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <i className="fas fa-sign-out-alt" /> Check-Out Guest
            </Link>
            <Link to="/reception/rooms" className="btn-primary" style={{ padding: '10px 20px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <i className="fas fa-search" /> Check Availability
            </Link>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3>Today&apos;s Arrivals</h3>
            <Link to="/reception/checkin" className="btn-primary" style={{ padding: '6px 12px', fontSize: 12, textDecoration: 'none' }}>View All</Link>
          </div>
          <div className="card-body">
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Guest</th>
                    <th>Room</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={3}>Loading…</td></tr>
                  ) : todayArrivals.length === 0 ? (
                    <tr><td colSpan={3}>No arrivals scheduled today.</td></tr>
                  ) : (
                    todayArrivals.slice(0, 5).map((b) => {
                      const guest = getGuest(b.guestId)
                      const room = getRoom(b.roomId)
                      return (
                        <tr key={b.id}>
                          <td>{guest?.name ?? '—'}</td>
                          <td>{room?.number ?? b.roomId}</td>
                          <td><span className={`badge badge-${getStatusBadge(b.status)}`}>{b.status}</span></td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Today&apos;s Departures</h3>
            <Link to="/reception/checkout" className="btn-primary" style={{ padding: '6px 12px', fontSize: 12, textDecoration: 'none' }}>View All</Link>
          </div>
          <div className="card-body">
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Guest</th>
                    <th>Room</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={3}>Loading…</td></tr>
                  ) : todayDepartures.length === 0 ? (
                    <tr><td colSpan={3}>No departures scheduled today.</td></tr>
                  ) : (
                    todayDepartures.slice(0, 5).map((b) => {
                      const guest = getGuest(b.guestId)
                      const room = getRoom(b.roomId)
                      return (
                        <tr key={b.id}>
                          <td>{guest?.name ?? '—'}</td>
                          <td>{room?.number ?? b.roomId}</td>
                          <td><span className={`badge badge-${getStatusBadge(b.status)}`}>{b.status}</span></td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Room Overview</h3>
          <Link to="/reception/rooms" className="btn-primary" style={{ padding: '6px 12px', fontSize: 12, textDecoration: 'none' }}>View All</Link>
        </div>
        <div className="card-body">
          <div className="room-grid">
            {loading ? (
              <p style={{ color: 'var(--text-dim)' }}>Loading…</p>
            ) : rooms.length === 0 ? (
              <p style={{ color: 'var(--text-dim)' }}>No rooms found.</p>
            ) : (
              rooms.slice(0, 12).map((r) => {
                const type = getRoomType(r.typeId)
                return (
                  <div key={r.id} className={`room-card ${r.status}`}>
                    <h4 style={{ marginBottom: 4 }}>Room {r.number}</h4>
                    <p style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 8 }}>{type?.name ?? '—'}</p>
                    <span className={`badge badge-${getStatusBadge(r.status)}`}>{r.status}</span>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export default ReceptionDashboardPage
