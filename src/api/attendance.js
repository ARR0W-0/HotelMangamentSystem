import { api } from './client.js'

/**
 * Attendance REST API. Used by:
 * - AdminAttendancePage (all staff)
 * - ReceptionAttendancePage, HousekeeperAttendancePage (my records)
 * Expects backend endpoints like:
 *   GET /attendance?date=2026-01-10&period=today
 *   GET /attendance/me  (current user's records)
 */

const unwrap = (payload, fallback = []) => {
  if (Array.isArray(payload)) return payload
  if (payload?.data !== undefined) return payload.data
  if (payload?.attendance !== undefined) return payload.attendance
  return payload ?? fallback
}

export const attendanceApi = {
  async getAttendance(params = {}) {
    const search = new URLSearchParams(params).toString()
    const path = search ? `attendance?${search}` : 'attendance'
    const data = await api.get(path)
    return unwrap(data)
  },

  async getMyAttendance(staffId, params = {}) {
    const searchParams = new URLSearchParams({ ...params, staffId }).toString()
    const path = searchParams ? `attendance/me?${searchParams}` : 'attendance/me'
    const data = await api.get(path)
    return unwrap(data)
  },

  async getOpenShift(staffId) {
    if (!staffId) return null
    try {
      const query = `?staffId=${encodeURIComponent(staffId)}`
      const data = await api.get(`attendance/open${query}`)
      return data?.data ?? data ?? null
    } catch (err) {
      // Backwards compatible fallback (if backend hasn't been restarted yet and /attendance/open doesn't exist)
      if (err?.status === 404) {
        const records = await this.getMyAttendance(staffId).catch(() => [])
        const list = Array.isArray(records) ? records : []
        return list.find((r) => !r?.clockOutUtc && !r?.clockOut) ?? null
      }
      throw err
    }
  },

  async getSummary(date) {
    const query = date ? `?date=${encodeURIComponent(date)}` : ''
    const data = await api.get(`attendance/summary${query}`)
    return unwrap(data, null)
  },

  async clockIn(staffId, payload = {}) {
    if (!staffId) {
      throw new Error('staffId is required to clock in')
    }
    const timestampUtc = new Date().toISOString()
    const data = await api.post('attendance/clock-in', { staffId, timestampUtc, ...payload })
    return data?.data ?? data
  },

  async clockOut(staffId, payload = {}) {
    if (!staffId) {
      throw new Error('staffId is required to clock out')
    }
    const timestampUtc = new Date().toISOString()
    const data = await api.post('attendance/clock-out', { staffId, timestampUtc, ...payload })
    return data?.data ?? data
  },

  async updateRecord(id, payload) {
    return api.patch(`attendance/${id}`, payload)
  },

  async deleteRecord(id) {
    return api.delete(`attendance/${id}`)
  },
}
