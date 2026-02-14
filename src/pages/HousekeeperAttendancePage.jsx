import { useEffect, useState } from 'react'
import { attendanceApi } from '../api/attendance.js'
import { useAuth } from '../context/useAuth.js'
import { normalizeAttendanceRecord } from '../utils/dataNormalizers.js'

const getLocalDateKey = (value = new Date()) => {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function HousekeeperAttendancePage() {
  const { currentUser } = useAuth()
  const staffId = currentUser?.id ?? null
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(Boolean(staffId))
  const [clocking, setClocking] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [statusMessage, setStatusMessage] = useState('')

  const load = async () => {
    if (!staffId) {
      setRecords([])
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const list = await attendanceApi.getMyAttendance(staffId)
      const safeList = Array.isArray(list) ? list : []
      setRecords(safeList.map(normalizeAttendanceRecord))
    } catch (_) {}
    finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [staffId])

  const todayKey = getLocalDateKey()
  const todayRecord = records.find((a) => a.date === todayKey) || null
  const openRecord = records.find((a) => !a.clockOut) || null
  const highlightedRecord = todayRecord || openRecord || null
  const isClockedIn = Boolean(openRecord)

  const handleClockIn = async () => {
    if (!staffId) return
    setErrorMessage('')
    setStatusMessage('')
    setClocking(true)
    try {
      const created = await attendanceApi.clockIn(staffId)
      const normalized = normalizeAttendanceRecord(created ?? {})
      await load()
      setStatusMessage(`Clocked in at ${normalized.clockIn || 'the current time'}`)
    } catch (error) {
      setErrorMessage(error?.message ?? 'Unable to clock in right now')
    }
    finally {
      setClocking(false)
    }
  }

  const handleClockOut = async () => {
    if (!staffId) return
    setErrorMessage('')
    setStatusMessage('')
    setClocking(true)
    try {
      const updated = await attendanceApi.clockOut(staffId)
      const normalized = normalizeAttendanceRecord(updated ?? {})
      await load()
      setStatusMessage(
        normalized.clockOut
          ? `Clocked out at ${normalized.clockOut} · Total ${normalized.totalHours ?? 0} hrs`
          : 'Clock-out recorded'
      )
    } catch (error) {
      setErrorMessage(error?.message ?? 'Unable to clock out right now')
    }
    finally {
      setClocking(false)
    }
  }

  const sortedRecords = [...records].sort((a, b) => (b.date || '').localeCompare(a.date || ''))

  return (
    <>
      <div className="header">
        <div className="header-left">
          <h1>My Attendance</h1>
          <p>View your clock in/out records</p>
        </div>
        <div className="header-right">
          {!staffId ? (
            <span style={{ color: 'var(--text-dim)', fontSize: 13 }}>Sign in to manage attendance.</span>
          ) : !isClockedIn ? (
            <button type="button" className="btn-primary" onClick={handleClockIn} disabled={clocking}>
              {clocking ? '…' : 'Clock In'}
            </button>
          ) : (
            <button type="button" className="btn-primary" style={{ background: 'var(--neon-red)' }} onClick={handleClockOut} disabled={clocking}>
              {clocking ? '…' : 'Clock Out'}
            </button>
          )}
        </div>
      </div>

        {(statusMessage || errorMessage) && (
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-body">
              {statusMessage && (
                <p style={{ color: '#19c37d', margin: 0 }}>{statusMessage}</p>
              )}
              {errorMessage && (
                <p style={{ color: 'var(--neon-red)', margin: statusMessage ? '8px 0 0' : 0 }}>
                  {errorMessage}
                </p>
              )}
            </div>
          </div>
        )}

        {highlightedRecord && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-body">
              <strong>{todayRecord ? 'Today' : 'Current shift'}:</strong> Clocked in at {highlightedRecord.clockIn ?? '—'}
              {highlightedRecord.clockOut &&
                ` • Clocked out at ${highlightedRecord.clockOut} • Total: ${highlightedRecord.totalHours ?? 0} hrs`}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h3>Attendance History</h3>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Clock In</th>
                  <th>Clock Out</th>
                  <th>Total Hours</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={4}>Loading…</td></tr>
                ) : sortedRecords.length === 0 ? (
                  <tr><td colSpan={4} style={{ color: 'var(--text-dim)' }}>No records yet.</td></tr>
                ) : (
                  sortedRecords.map((a) => (
                    <tr key={a.id}>
                      <td>{a.date}</td>
                      <td>{a.clockIn}</td>
                      <td>{a.clockOut ?? '—'}</td>
                      <td>{a.totalHours != null ? `${a.totalHours} hrs` : '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  )
}

export default HousekeeperAttendancePage
