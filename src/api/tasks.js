import { api } from './client.js'

/**
 * Housekeeping tasks REST API. Used by HousekeeperDashboardPage, HousekeeperTasksPage.
 * Expects backend endpoints like:
 *   GET    /tasks        -> list (optional ?userId= for my tasks)
 *   GET    /tasks/:id
 *   PATCH  /tasks/:id    -> update status (pending | in-progress | completed)
 */

export const tasksApi = {
  async getTasks(params = {}) {
    const search = new URLSearchParams(params).toString()
    const path = search ? `tasks?${search}` : 'tasks'
    const data = await api.get(path)
    return Array.isArray(data) ? data : data?.data ?? data?.tasks ?? []
  },

  async getMyTasks() {
    const data = await api.get('tasks/me')
    return Array.isArray(data) ? data : data?.data ?? data?.tasks ?? []
  },

  async getTask(id) {
    const data = await api.get(`tasks/${id}`)
    return data?.data ?? data
  },

  async updateTask(id, payload) {
    const response = await api.patch(`tasks/${id}`, payload)
    // API returns ApiResponse<T> with { success, data, message }
    // Extract data if it exists, otherwise return the full response
    if (response?.data !== undefined) {
      return response.data
    }
    return response
  },

  async updateTaskStatus(id, status) {
    const response = await api.patch(`tasks/${id}`, { status })
    return response?.data ?? response
  },

  async getCompletedTasks() {
    const data = await api.get('tasks/completed')
    // API returns ApiResponse<IReadOnlyList<CleaningTaskDto>>
    // Structure: { success: true, data: [...tasks...], message: "..." }
    if (Array.isArray(data)) {
      return data
    }
    // Try to extract from wrapped response
    if (data?.data && Array.isArray(data.data)) {
      return data.data
    }
    // Fallback
    return data?.tasks ?? []
  },

  async getDashboard() {
    try {
      const data = await api.get('tasks/dashboard')
      // API returns ApiResponse<HousekeeperDashboardDto>
      return data?.data ?? data
    } catch (err) {
      // Backwards compatible fallback while backend is restarting / older build is running
      if (err?.status === 404) {
        const unwrapList = (payload) => {
          if (Array.isArray(payload)) return payload
          const list = payload?.data ?? payload?.tasks ?? []
          return Array.isArray(list) ? list : []
        }

        const [activeRaw, completedRaw, roomsRaw] = await Promise.all([
          api.get('tasks/me').catch(() => []),
          api.get('tasks/completed').catch(() => []),
          api.get('rooms').catch(() => []),
        ])

        const activeTasks = unwrapList(activeRaw)
        const completedTasks = unwrapList(completedRaw)
        const rooms = unwrapList(roomsRaw)

        const norm = (v) => (v ?? '').toString().toLowerCase()
        const allActive = activeTasks.filter((t) => norm(t.status) !== 'completed')

        const checkoutActive = allActive.filter((t) => norm(t.taskType) === 'checkout')
        const dailyActive = allActive.filter((t) => norm(t.taskType) === 'daily')

        const roomStatus = (r) => norm(r.status)

        return {
          totalTasks: allActive.length,
          pendingTasks: allActive.filter((t) => norm(t.status) === 'pending').length,
          inProgressTasks: allActive.filter((t) => norm(t.status) === 'in-progress').length,
          completedTasks: completedTasks.filter((t) => norm(t.status) === 'completed').length,
          checkoutTasks: checkoutActive.length,
          dailyTasks: dailyActive.length,
          roomsCleaning: rooms.filter((r) => roomStatus(r) === 'cleaning').length,
          roomsAvailable: rooms.filter((r) => roomStatus(r) === 'available').length,
          roomsOccupied: rooms.filter((r) => roomStatus(r) === 'occupied').length,
          recentCheckoutTasks: checkoutActive.slice(0, 5),
          recentDailyTasks: dailyActive.slice(0, 5),
        }
      }

      throw err
    }
  },

  async createTask(payload) {
    const response = await api.post('tasks', payload)
    // API returns ApiResponse<CleaningTaskDto>
    return response?.data ?? response
  },
}
