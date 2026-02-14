import { useState } from 'react'

function HousekeeperTasksPage() {
  const [tasks] = useState([
    {
      id: 1,
      room: '101',
      type: 'Deep Clean',
      priority: 'High',
      status: 'pending',
      assignee: 'Me',
    },
    {
      id: 2,
      room: '205',
      type: 'Standard Clean',
      priority: 'Normal',
      status: 'in-progress',
      assignee: 'Me',
    },
    {
      id: 3,
      room: '310',
      type: 'Quick Clean',
      priority: 'Low',
      status: 'completed',
      assignee: 'Me',
    },
  ])

  return (
    <div className="page">
      <div className="page-header">
        <h1>Cleaning Tasks</h1>
        <p>Your assigned cleaning tasks</p>
      </div>

      <div className="page-content">
        <div className="content-card">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Room</th>
                  <th>Task Type</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assignee</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <tr key={task.id}>
                    <td>Room {task.room}</td>
                    <td>{task.type}</td>
                    <td>
                      <span className={`badge badge-${task.priority.toLowerCase()}`}>
                        {task.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${task.status}`}>
                        {task.status}
                      </span>
                    </td>
                    <td>{task.assignee}</td>
                    <td>
                      {task.status !== 'completed' && (
                        <>
                          <button
                            type="button"
                            className="action-btn"
                            title="Start task"
                          >
                            <i className="fas fa-play" />
                          </button>
                          <button
                            type="button"
                            className="action-btn"
                            title="Complete task"
                          >
                            <i className="fas fa-check" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

export default HousekeeperTasksPage
