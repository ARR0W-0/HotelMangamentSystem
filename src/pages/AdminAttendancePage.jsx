import { useEffect, useMemo, useState } from 'react'
import { attendanceApi } from '../api/attendance.js'
import { staffApi } from '../api/staff.js'
import { normalizeAttendanceRecord } from '../utils/dataNormalizers.js'

const TODAY = new Date().toISOString().slice(0, 10)
const YESTERDAY = new Date(Date.now() - 864e5).toISOString().slice(0, 10)
const WEEK_AGO = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10)

function AdminAttendancePage() {
  const [attendance, setAttendance] = useState([])
  const [staff, setStaff] = useState([])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('today')
  const [summary, setSummary] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const [attList, staffList, summaryData] = await Promise.all([
        attendanceApi.getAttendance({ from: WEEK_AGO, to: TODAY }),
        staffApi.getStaff(),
        attendanceApi.getSummary(TODAY).catch(() => null),
      ])
      const safeAttendance = Array.isArray(attList) ? attList : []
      setAttendance(safeAttendance.map(normalizeAttendanceRecord))
      setStaff(Array.isArray(staffList) ? staffList : [])
      setSummary(summaryData ?? null)
    } catch (_) {
      setSummary(null)
    }
    finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const getUser = (id) => staff.find((u) => u.id === id) ?? { fullName: '—', role: '—' }

  const todayAttendance = useMemo(() => attendance.filter((a) => a.date === TODAY), [attendance])
  const onDuty = useMemo(() => todayAttendance.filter((a) => a.clockOut == null), [todayAttendance])
  const history = useMemo(() => {
    if (period === 'today') return attendance.filter((a) => a.date === TODAY)
    if (period === 'yesterday') return attendance.filter((a) => a.date === YESTERDAY)
    const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10)
    return attendance.filter((a) => a.date >= weekAgo && a.date <= TODAY)
  }, [attendance, period])

  const avgHours = useMemo(() => {
    if (todayAttendance.length === 0) return '0'
    const withTotals = todayAttendance.filter((a) => a.totalHours != null)
    if (withTotals.length === 0) return '0'
    const total = withTotals.reduce((sum, record) => sum + Number(record.totalHours || 0), 0)
    return (total / withTotals.length).toFixed(1)
  }, [todayAttendance])

  const completedToday = summary?.completedCount ?? todayAttendance.filter((a) => a.clockOut != null).length
  const totalHoursToday = summary?.totalHoursWorked ?? todayAttendance.reduce((sum, record) => sum + Number(record.totalHours || 0), 0)

  return (
    <>
      <div className="header">
        <div className="header-left">
          <h1>Staff Attendance</h1>
          <p>Monitor staff clock in/out records</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon green">
            <i className="fas fa-user-check" />
          </div>
          <div className="stat-info">
            <h3>{loading ? '…' : onDuty.length}</h3>
            <p>Currently On Duty</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue">
            <i className="fas fa-clock" />
          </div>
          <div className="stat-info">
            <h3>{avgHours}</h3>
            <p>Avg Hours/Day</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange">
            <i className="fas fa-exclamation-triangle" />
          </div>
          <div className="stat-info">
            <h3>{loading ? '…' : completedToday}</h3>
            <p>Completed Shifts Today</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple">
            <i className="fas fa-hourglass-half" />
          </div>
          <div className="stat-info">
            <h3>{loading ? '…' : totalHoursToday.toFixed(1)}</h3>
            <p>Total Hours Today</p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Currently On Duty</h3>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Staff Name</th>
                  <th>Role</th>
                  <th>Clock In Time</th>
                  <th>Duration</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5}>Loading…</td></tr>
                ) : onDuty.length === 0 ? (
                  <tr><td colSpan={5}>No staff currently on duty</td></tr>
                ) : (
                  onDuty.map((a) => {
                    const user = getUser(a.staffId)
                    return (
                      <tr key={a.id}>
                        <td>{user.fullName}</td>
                        <td>{user.role}</td>
                        <td>{a.clockIn}</td>
                        <td>—</td>
                        <td><span className="badge badge-success">On duty</span></td>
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
          <h3>Attendance History</h3>
          <div className="filter-group">
            <button type="button" className={`filter-btn ${period === 'today' ? 'active' : ''}`} onClick={() => setPeriod('today')}>Today</button>
            <button type="button" className={`filter-btn ${period === 'yesterday' ? 'active' : ''}`} onClick={() => setPeriod('yesterday')}>Yesterday</button>
            <button type="button" className={`filter-btn ${period === 'week' ? 'active' : ''}`} onClick={() => setPeriod('week')}>This Week</button>
          </div>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Staff Name</th>
                  <th>Role</th>
                  <th>Clock In</th>
                  <th>Clock Out</th>
                  <th>Total Hours</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6}>Loading…</td></tr>
                ) : history.length === 0 ? (
                  <tr><td colSpan={6}>No attendance records found</td></tr>
                ) : (
                  history.map((a) => {
                    const user = getUser(a.staffId)
                    return (
                      <tr key={a.id}>
                        <td>{a.date}</td>
                        <td>{user.fullName}</td>
                        <td>{user.role}</td>
                        <td>{a.clockIn}</td>
                        <td>{a.clockOut ?? '—'}</td>
                        <td>{a.totalHours != null ? `${a.totalHours} hrs` : 'In Progress'}</td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  )
}

export default AdminAttendancePage
