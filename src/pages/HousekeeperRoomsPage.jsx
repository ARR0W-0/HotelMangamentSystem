import { useMemo, useState } from 'react'
import { roomsApi } from '../api/rooms.js'
import { getStatusBadge } from '../utils/adminHelpers.js'
import { normalizeRoom, normalizeRoomType } from '../utils/dataNormalizers.js'
import { useDataRefresh } from '../hooks/useDataRefresh.js'

function HousekeeperRoomsPage() {
  const [rooms, setRooms] = useState([])
  const [roomTypes, setRoomTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')

  const load = async () => {
    setLoading(true)
      try {
        const [rList, tList] = await Promise.all([roomsApi.getRooms(), roomsApi.getRoomTypes()])
      const safeRooms = Array.isArray(rList) ? rList : []
      const safeTypes = Array.isArray(tList) ? tList : []
      setRooms(safeRooms.map(normalizeRoom))
      setRoomTypes(safeTypes.map(normalizeRoomType))
      } catch (_) {}
      finally {
      setLoading(false)
      }
  }

  useDataRefresh(load, {
    interval: 30000,
    enabled: true,
    refreshOnFocus: true,
    refreshOnVisibility: true,
  })

  const getRoomType = (typeId) => roomTypes.find((t) => t.id === typeId)
  const filtered = useMemo(() => {
    return rooms.filter((r) => {
      const normalizedStatus = (r.status ?? 'available').toString().toLowerCase()
      const matchStatus = statusFilter === 'all' || normalizedStatus === statusFilter
      const matchSearch = !search || String(r.number ?? '').toLowerCase().includes(search.toLowerCase())
      return matchStatus && matchSearch
    })
  }, [rooms, statusFilter, search])

  return (
    <>
      <div className="header">
        <div className="header-left">
          <h1>Room Status</h1>
          <p>View rooms and cleaning status</p>
        </div>
        <div className="header-right">
          <div className="search-wrapper">
            <i className="fas fa-search" />
            <input type="text" placeholder="Search room #..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
        <button type="button" className={`filter-btn ${statusFilter === 'all' ? 'active' : ''}`} onClick={() => setStatusFilter('all')}>All</button>
        <button type="button" className={`filter-btn ${statusFilter === 'cleaning' ? 'active' : ''}`} onClick={() => setStatusFilter('cleaning')}>Cleaning</button>
        <button type="button" className={`filter-btn ${statusFilter === 'available' ? 'active' : ''}`} onClick={() => setStatusFilter('available')}>Available</button>
        <button type="button" className={`filter-btn ${statusFilter === 'reserved' ? 'active' : ''}`} onClick={() => setStatusFilter('reserved')}>Reserved</button>
        <button type="button" className={`filter-btn ${statusFilter === 'occupied' ? 'active' : ''}`} onClick={() => setStatusFilter('occupied')}>Occupied</button>
        <button type="button" className={`filter-btn ${statusFilter === 'maintenance' ? 'active' : ''}`} onClick={() => setStatusFilter('maintenance')}>Maintenance</button>
      </div>

      <div className="room-grid">
        {loading ? <p style={{ color: 'var(--text-dim)' }}>Loading…</p> : filtered.map((r) => {
          const type = getRoomType(String(r.typeId ?? ''))
          const status = (r.status ?? 'available').toString().toLowerCase()
          return (
            <div key={r.id} className={`room-card ${status}`}>
              <h4 style={{ marginBottom: 4 }}>Room {r.number || '—'}</h4>
              <p style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 8 }}>{type?.name ?? '—'}</p>
              <span className={`badge badge-${getStatusBadge(status)}`}>{status}</span>
            </div>
          )
        })}
      </div>
    </>
  )
}

export default HousekeeperRoomsPage
