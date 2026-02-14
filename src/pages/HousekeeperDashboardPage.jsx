import { useEffect, useMemo, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { tasksApi } from '../api/tasks.js'
import { attendanceApi } from '../api/attendance.js'
import { useDataRefresh } from '../hooks/useDataRefresh.js'
import { useAuth } from '../context/useAuth.js'
import TaskNotificationBell from '../components/TaskNotificationBell.jsx'

function HousekeeperDashboardPage() {
  const { currentUser } = useAuth()
  const staffId = currentUser?.id ?? null
  const [dashboard, setDashboard] = useState(null)
  const [openShift, setOpenShift] = useState(null)
  const [loading, setLoading] = useState(true)
  const [now, setNow] = useState(() => Date.now())
  const [notifications, setNotifications] = useState([])
  const [lastTaskTotal, setLastTaskTotal] = useState(null)
  const notificationCreatedForTotalRef = useRef(new Set())
  const hasCheckedOnLoginRef = useRef(false)

  // Load persisted notifications and last seen task count from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('housekeeper_notifications')
      const storedLastTotal = localStorage.getItem('housekeeper_last_task_total')
      if (stored) {
        const parsed = JSON.parse(stored)
        setNotifications(parsed)
      }
      if (storedLastTotal) {
        const parsedTotal = parseInt(storedLastTotal, 10)
        if (!isNaN(parsedTotal)) {
          setLastTaskTotal(parsedTotal)
          notificationCreatedForTotalRef.current.add(parsedTotal)
        }
      }
    } catch (err) {
      console.warn('Failed to load persisted notifications:', err)
    }
  }, [])

  // Persist notifications to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('housekeeper_notifications', JSON.stringify(notifications))
    } catch (err) {
      console.warn('Failed to persist notifications:', err)
    }
  }, [notifications])

  // Persist last task total to localStorage
  useEffect(() => {
    if (lastTaskTotal !== null) {
      try {
        localStorage.setItem('housekeeper_last_task_total', String(lastTaskTotal))
      } catch (err) {
        console.warn('Failed to persist last task total:', err)
      }
    }
  }, [lastTaskTotal])

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000 * 10) // update every 10s
    return () => clearInterval(id)
  }, [])

  const load = async () => {
    setLoading(true)
    try {
      const [dashboardData, open] = await Promise.all([
        tasksApi.getDashboard(),
        staffId ? attendanceApi.getOpenShift(staffId) : Promise.resolve(null),
      ])
      setDashboard(dashboardData)

      const currentTotal = dashboardData?.totalTasks ?? 0
      setLastTaskTotal((prev) => {
        // First load after login: check if there are tasks that were assigned while user was away
        if (prev === null && !hasCheckedOnLoginRef.current) {
          hasCheckedOnLoginRef.current = true
          // If there are pending tasks on first load, create notification for them
          if (currentTotal > 0) {
            const message =
              currentTotal === 1
                ? 'You have 1 pending cleaning task assigned to you.'
                : `You have ${currentTotal} pending cleaning tasks assigned to you.`
            setNotifications((existing) => {
              // Check if we already have this notification to avoid duplicates
              const hasExisting = existing.some((n) => n.message === message)
              if (hasExisting) return existing
              return [
                {
                  id: `login-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                  message,
                  createdAt: new Date().toISOString(),
                  read: false,
                },
                ...existing,
              ]
            })
          }
          notificationCreatedForTotalRef.current.add(currentTotal)
          return currentTotal
        }
        // Subsequent loads: check for new tasks
        if (prev !== null && currentTotal > prev && !notificationCreatedForTotalRef.current.has(currentTotal)) {
          const added = currentTotal - prev
          const message =
            added === 1
              ? 'A new cleaning task has been assigned to you.'
              : `${added} new cleaning tasks have been assigned to you.`
          setNotifications((existing) => [
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
              message,
              createdAt: new Date().toISOString(),
              read: false,
            },
            ...existing,
          ])
          notificationCreatedForTotalRef.current.add(currentTotal)
        }
        return currentTotal
      })
      setOpenShift(open)
    } catch (error) {
      console.error('Failed to load dashboard:', error)
    } finally {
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

  // Reset check flag when component mounts (user logs in)
  useEffect(() => {
    hasCheckedOnLoginRef.current = false
    load()
  }, [])

  // Extract values from dashboard data
  const totalTasks = dashboard?.totalTasks ?? 0
  const pending = dashboard?.pendingTasks ?? 0
  const inProgress = dashboard?.inProgressTasks ?? 0
  const completed = dashboard?.completedTasks ?? 0
  const checkoutTasks = dashboard?.recentCheckoutTasks ?? []
  const dailyTasks = dashboard?.recentDailyTasks ?? []

  const shift = useMemo(() => {
    if (!openShift) return { status: 'off', startedAt: null, duration: '—' }

    const clockInUtc = openShift.clockInUtc ? new Date(openShift.clockInUtc) : null
    if (!clockInUtc || Number.isNaN(clockInUtc.getTime())) {
      return { status: 'on', startedAt: openShift.clockIn ?? '—', duration: '—' }
    }

    const diffMs = Math.max(0, now - clockInUtc.getTime())
    const totalSeconds = Math.floor(diffMs / 1000)
    const hours = Math.floor(totalSeconds / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const pad2 = (v) => String(v).padStart(2, '0')

    return {
      status: 'on',
      startedAt: openShift.clockIn ?? clockInUtc.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      duration: `${pad2(hours)}:${pad2(minutes)}`,
    }
  }, [openShift, now])

  return (
    <>
      <div className="header">
        <div className="header-left">
          <h1>Dashboard</h1>
          <p>Welcome back! Here are your tasks for today.</p>
        </div>
        <div className="header-right" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <TaskNotificationBell
            notifications={notifications}
            onMarkAllRead={() =>
              setNotifications((list) => list.map((n) => ({ ...n, read: true })))
            }
            onClearAll={() => setNotifications([])}
          />
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon blue">
            <i className="fas fa-list" />
          </div>
          <div className="stat-info">
            <h3>{loading ? '…' : totalTasks}</h3>
            <p>Total Tasks Today</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange">
            <i className="fas fa-hourglass-half" />
          </div>
          <div className="stat-info">
            <h3>{pending}</h3>
            <p>Pending</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon cyan">
            <i className="fas fa-spinner" />
          </div>
          <div className="stat-info">
            <h3>{inProgress}</h3>
            <p>In Progress</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">
            <i className="fas fa-check-circle" />
          </div>
          <div className="stat-info">
            <h3>{completed}</h3>
            <p>Completed</p>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3>Checkout Tasks</h3>
            <Link to="/housekeeper/tasks" className="btn-primary" style={{ padding: '6px 12px', fontSize: 12, textDecoration: 'none' }}>View All</Link>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gap: 12 }}>
              {loading ? (
                <p style={{ color: 'var(--text-dim)' }}>Loading…</p>
              ) : checkoutTasks.length === 0 ? (
                <p style={{ color: 'var(--text-dim)' }}>No checkout tasks assigned.</p>
              ) : (
                checkoutTasks.map((t) => {
                  return (
                    <div
                      key={t.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: 12,
                        background: 'var(--surface-input)',
                        borderRadius: 10,
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div>
                        <strong>Room {t.roomNumber ?? t.roomId}</strong>
                        <span style={{ marginLeft: 8, fontSize: 12, color: 'var(--text-dim)' }}>Checkout</span>
                      </div>
                      <span
                        className={`badge ${t.status === 'completed' ? 'badge-success' : t.status === 'in-progress' ? 'badge-info' : 'badge-warning'}`}
                      >
                        {t.status}
                      </span>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Daily Tasks</h3>
            <Link to="/housekeeper/tasks" className="btn-primary" style={{ padding: '6px 12px', fontSize: 12, textDecoration: 'none' }}>View All</Link>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gap: 12 }}>
              {loading ? (
                <p style={{ color: 'var(--text-dim)' }}>Loading…</p>
              ) : dailyTasks.length === 0 ? (
                <p style={{ color: 'var(--text-dim)' }}>No daily tasks assigned.</p>
              ) : (
                dailyTasks.map((t) => {
                  return (
                    <div
                      key={t.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: 12,
                        background: 'var(--surface-input)',
                        borderRadius: 10,
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div>
                        <strong>Room {t.roomNumber ?? t.roomId}</strong>
                        <span style={{ marginLeft: 8, fontSize: 12, color: 'var(--text-dim)' }}>Daily</span>
                      </div>
                      <span
                        className={`badge ${t.status === 'completed' ? 'badge-success' : t.status === 'in-progress' ? 'badge-info' : 'badge-warning'}`}
                      >
                        {t.status}
                      </span>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3>Current Shift</h3>
            <Link
              to="/housekeeper/attendance"
              className="btn-secondary"
              style={{ padding: '6px 12px', fontSize: 12, textDecoration: 'none' }}
            >
              My Attendance
            </Link>
          </div>
          <div className="card-body">
            {!staffId ? (
              <div style={{ textAlign: 'center', padding: 20 }}>
                <div style={{ fontSize: 18, fontWeight: 800 }}>—</div>
                <p style={{ color: 'var(--text-dim)', marginTop: 10 }}>Sign in to view shift status.</p>
              </div>
            ) : shift.status === 'off' ? (
              <div style={{ textAlign: 'center', padding: 20 }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-dim)' }}>Off shift</div>
                <p style={{ color: 'var(--text-dim)', marginTop: 10 }}>Clock in from My Attendance to start tracking time.</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 12, padding: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: 12, background: 'var(--surface-input)', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-dim)' }}>Status</span>
                  <strong style={{ color: 'var(--neon-green)' }}>On shift</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: 12, background: 'var(--surface-input)', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-dim)' }}>Clock in</span>
                  <strong>{shift.startedAt}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: 12, background: 'var(--surface-input)', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-dim)' }}>Elapsed</span>
                  <strong style={{ color: 'var(--neon-blue)' }}>{shift.duration}</strong>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export default HousekeeperDashboardPage
