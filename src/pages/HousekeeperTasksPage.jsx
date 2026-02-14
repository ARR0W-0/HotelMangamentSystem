import { useEffect, useState } from 'react'
import { useAuth } from '../context/useAuth.js'
import { tasksApi } from '../api/tasks.js'
import { roomsApi } from '../api/rooms.js'

function HousekeeperTasksPage() {
  const { currentUser } = useAuth()
  const [tasks, setTasks] = useState([])
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [modalTaskId, setModalTaskId] = useState(null)
  const [modalStatus, setModalStatus] = useState('pending')
  const [modalNotes, setModalNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      let tList = []
      if (statusFilter === 'completed') {
        tList = await tasksApi.getCompletedTasks()
      } else if (statusFilter === 'pending') {
        // Get all active tasks and filter for pending
        const allTasks = await tasksApi.getMyTasks()
        tList = allTasks.filter(t => (t.status ?? '').toLowerCase() === 'pending')
      } else if (statusFilter === 'in-progress') {
        // Get all active tasks and filter for in-progress
        const allTasks = await tasksApi.getMyTasks()
        tList = allTasks.filter(t => (t.status ?? '').toLowerCase() === 'in-progress')
      } else {
        // 'all' - get all active tasks (excluding completed)
        tList = await tasksApi.getMyTasks()
      }
      const rList = await roomsApi.getRooms()
      setTasks(Array.isArray(tList) ? tList : [])
      setRooms(Array.isArray(rList) ? rList : [])
    } catch (error) {
      console.error('Failed to load tasks:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true

    const run = () => {
      if (!active) return
    load()
    }

    run()
    const id = setInterval(run, 30000) // auto-refresh every 30s

    return () => {
      active = false
      clearInterval(id)
    }
  }, [statusFilter]) // Reload when filter changes

  const getRoom = (id) => rooms.find((r) => r.id === id)

  // Split tasks by type
  // When "completed" filter is selected, backend already returns only completed tasks
  // When other filters are selected, backend already excludes completed tasks
  const checkoutTasks = tasks.filter((t) => {
    const taskType = (t.taskType ?? '').toLowerCase()
    return taskType === 'checkout'
  })

  const dailyTasks = tasks.filter((t) => {
    const taskType = (t.taskType ?? '').toLowerCase()
    return taskType === 'daily'
  })

  const filteredCheckoutTasks = checkoutTasks
  const filteredDailyTasks = dailyTasks

  const modalTask = modalTaskId ? tasks.find((t) => t.id === modalTaskId) : null

  const openModal = (t) => {
    setModalTaskId(t.id)
    setModalStatus(t.status)
    setModalNotes(t.notes ?? '')
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    if (!modalTaskId) return
    setSaving(true)

    // Store the task before update to check its type
    const taskBeforeUpdate = tasks.find(t => t.id === modalTaskId)
    const previousStatus = taskBeforeUpdate?.status

    try {
      const response = await tasksApi.updateTask(modalTaskId, { status: modalStatus, notes: modalNotes })

      // Close modal first
      setModalTaskId(null)

      // Update filter based on new status
      if (modalStatus === 'completed') {
        // For daily tasks, switch to completed filter to show them
        // For checkout tasks, they are now kept as completed so they will show in completed view too
        setStatusFilter('completed')
      } else if (modalStatus === 'in-progress') {
        // Switch to in-progress filter to show the updated task
        setStatusFilter('in-progress')
      } else if (modalStatus === 'pending') {
        // Switch to pending filter to show the updated task
        setStatusFilter('pending')
      }
      // Note: statusFilter change will trigger useEffect to reload data

    } catch (error) {
      console.error('Failed to update task:', error)
      const errorMessage = error?.message ?? error?.data?.message ?? 'Failed to update task. Please try again.'
      alert(errorMessage)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="header">
        <div className="header-left">
          <h1>My Tasks</h1>
          <p>Manage your cleaning tasks</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body" style={{ padding: '20px' }}>
          <div className="filter-group">
            {['all', 'pending', 'in-progress', 'completed'].map((s) => (
              <button
                key={s}
                type="button"
                className={`filter-btn ${statusFilter === s ? 'active' : ''}`}
                onClick={() => setStatusFilter(s)}
              >
                {s === 'all' ? 'Active Tasks' : s === 'in-progress' ? 'In Progress' : s === 'completed' ? 'Completed Tasks' : s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tasks Grid - Side by Side */}
      <div className="grid-2" style={{ gap: 20, gridTemplateColumns: '1fr 1fr', width: '100%' }}>
        {/* Checkout Tasks Section */}
        <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <div className="card-header" style={{ padding: '20px', borderBottom: '1px solid var(--border-subtle)' }}>
            <h3 style={{ margin: 0, marginBottom: 8 }}>Checkout Cleaning Tasks</h3>
            <div style={{ display: 'flex', gap: 15, fontSize: 13, alignItems: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ display: 'inline-block', width: 12, height: 12, background: 'var(--neon-red)', borderRadius: 3 }} />
                Urgent
              </span>
          </div>
        </div>
          <div className="card-body" style={{ padding: '20px', flex: 1, overflowY: 'auto' }}>
          <div style={{ display: 'grid', gap: 12 }}>
            {loading ? (
                <p style={{ color: 'var(--text-dim)', textAlign: 'center', padding: '40px 20px' }}>Loading…</p>
              ) : filteredCheckoutTasks.length === 0 ? (
                <p style={{ textAlign: 'center', color: 'var(--text-dim)', padding: '40px 20px' }}>
                  {statusFilter === 'completed' ? 'No completed checkout tasks' : 'No checkout tasks assigned'}
                </p>
            ) : (
                filteredCheckoutTasks.map((t) => {
                const room = getRoom(t.roomId)
                  const isCompleted = t.status === 'completed' || statusFilter === 'completed'
                  const formatDate = (dateStr) => {
                    if (!dateStr) return ''
                    try {
                      const date = new Date(dateStr)
                      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                    } catch {
                      return dateStr
                    }
                  }
                return (
                  <div
                    key={t.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                        padding: '16px 20px',
                        background: isCompleted ? 'var(--surface-subtle)' : 'var(--surface-input)',
                      borderRadius: 10,
                        border: `1px solid ${isCompleted ? 'var(--neon-green)' : 'var(--border-subtle)'}`,
                        gap: 15,
                        opacity: isCompleted ? 0.85 : 1,
                    }}
                  >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong style={{ display: 'block', marginBottom: 4 }}>Room {room?.number ?? t.roomNumber ?? t.roomId}</strong>
                        <p style={{ margin: '4px 0', fontSize: 12, color: 'var(--text-dim)' }}>Checkout cleaning</p>
                        {t.createdAtUtc && (
                          <span style={{ fontSize: 11, color: 'var(--text-dim)', display: 'block', marginTop: 4 }}>
                            Created: {formatDate(t.createdAtUtc)}
                          </span>
                        )}
                        {isCompleted && t.completedAtUtc && (
                          <span style={{ fontSize: 11, color: 'var(--neon-green)', display: 'block', marginTop: 4, fontWeight: 500 }}>
                            ✓ Completed: {formatDate(t.completedAtUtc)}
                          </span>
                        )}
                        {t.notes && (
                          <p style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4, fontStyle: 'italic' }}>{t.notes}</p>
                        )}
                    </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                        <span className="badge badge-danger">urgent</span>
                        <span className={`badge ${t.status === 'completed' ? 'badge-success' : t.status === 'in-progress' ? 'badge-info' : 'badge-warning'}`}>
                          {t.status === 'completed' ? 'Completed' : t.status}
                        </span>
                        {!isCompleted && (
                          <button type="button" className="btn-primary" style={{ padding: '6px 14px', fontSize: 12, whiteSpace: 'nowrap' }} onClick={() => openModal(t)}>
                        Update
                      </button>
                        )}
                    </div>
                  </div>
                )
              })
            )}
            </div>
          </div>
        </div>

        {/* Daily Cleaning Tasks Section */}
        <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <div className="card-header" style={{ padding: '20px', borderBottom: '1px solid var(--border-subtle)' }}>
            <h3 style={{ margin: 0, marginBottom: 8 }}>Daily Cleaning Tasks</h3>
            <div style={{ display: 'flex', gap: 15, fontSize: 13, alignItems: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ display: 'inline-block', width: 12, height: 12, background: 'var(--neon-blue)', borderRadius: 3 }} />
                Normal
              </span>
            </div>
          </div>
          <div className="card-body" style={{ padding: '20px', flex: 1, overflowY: 'auto' }}>
            <div style={{ display: 'grid', gap: 12 }}>
              {loading ? (
                <p style={{ color: 'var(--text-dim)', textAlign: 'center', padding: '40px 20px' }}>Loading…</p>
              ) : filteredDailyTasks.length === 0 ? (
                <p style={{ textAlign: 'center', color: 'var(--text-dim)', padding: '40px 20px' }}>
                  {statusFilter === 'completed' ? 'No completed daily cleaning tasks' : 'No daily cleaning tasks assigned'}
                </p>
              ) : (
                filteredDailyTasks.map((t) => {
                  const room = getRoom(t.roomId)
                  const isCompleted = t.status === 'completed' || statusFilter === 'completed'
                  const formatDate = (dateStr) => {
                    if (!dateStr) return ''
                    try {
                      const date = new Date(dateStr)
                      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                    } catch {
                      return dateStr
                    }
                  }
                  return (
                    <div
                      key={t.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '16px 20px',
                        background: isCompleted ? 'var(--surface-subtle)' : 'var(--surface-input)',
                        borderRadius: 10,
                        border: `1px solid ${isCompleted ? 'var(--neon-green)' : 'var(--border-subtle)'}`,
                        gap: 15,
                        opacity: isCompleted ? 0.85 : 1,
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong style={{ display: 'block', marginBottom: 4 }}>Room {room?.number ?? t.roomNumber ?? t.roomId}</strong>
                        <p style={{ margin: '4px 0', fontSize: 12, color: 'var(--text-dim)' }}>{t.notes || 'Daily cleaning'}</p>
                        {t.createdAtUtc && (
                          <span style={{ fontSize: 11, color: 'var(--text-dim)', display: 'block', marginTop: 4 }}>
                            Created: {formatDate(t.createdAtUtc)}
                          </span>
                        )}
                        {t.startedAtUtc && (
                          <span style={{ fontSize: 11, color: 'var(--neon-blue)', display: 'block', marginTop: 4 }}>
                            Started: {formatDate(t.startedAtUtc)}
                          </span>
                        )}
                        {isCompleted && t.completedAtUtc && (
                          <span style={{ fontSize: 11, color: 'var(--neon-green)', display: 'block', marginTop: 4, fontWeight: 500 }}>
                            ✓ Completed: {formatDate(t.completedAtUtc)}
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                        <span className="badge badge-info">normal</span>
                        <span className={`badge ${t.status === 'completed' ? 'badge-success' : t.status === 'in-progress' ? 'badge-info' : 'badge-warning'}`}>
                          {t.status === 'completed' ? 'Completed' : t.status}
                        </span>
                        {!isCompleted && (
                          <button type="button" className="btn-primary" style={{ padding: '6px 14px', fontSize: 12, whiteSpace: 'nowrap' }} onClick={() => openModal(t)}>
                            Update
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {modalTaskId && modalTask && (
        <div className="modal-overlay" onClick={() => !saving && setModalTaskId(null)}>
          <div className="modal-content card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 400 }}>
            <div className="card-header">
              <h3>Update Task – Room {getRoom(modalTask.roomId)?.number ?? modalTask.roomNumber ?? modalTask.roomId}</h3>
              <button type="button" className="modal-close" onClick={() => !saving && setModalTaskId(null)}>&times;</button>
            </div>
            <form onSubmit={handleUpdate} className="card-body">
              <div className="form-group">
                <label>Status</label>
                <select
                  value={modalStatus}
                  onChange={(e) => setModalStatus(e.target.value)}
                  disabled={saving}
                >
                  <option value="pending">Pending</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  rows={3}
                  disabled={saving}
                />
              </div>
              {modalTask.taskType === 'checkout' && modalStatus === 'completed' && (
                <div style={{
                  padding: '12px',
                  background: 'var(--surface-subtle)',
                  borderRadius: 8,
                  marginBottom: 16,
                  fontSize: 13,
                  color: 'var(--text-dim)'
                }}>
                  <strong>Note:</strong> Completing this checkout task will update the room status automatically.
              </div>
              )}
              <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : 'Save'}
                </button>
                <button type="button" onClick={() => !saving && setModalTaskId(null)} disabled={saving}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

export default HousekeeperTasksPage
