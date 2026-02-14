import { api } from './client.js'

/**
 * Staff/Users REST API. Used by AdminStaffPage.
 * Expects backend endpoints like:
 *   GET  /staff     -> list users/staff
 *   GET  /staff/:id
 *   POST /staff     -> create
 *   PATCH /staff/:id -> update
 */

export const staffApi = {
  async getStaff() {
    const data = await api.get('staff')
    return Array.isArray(data) ? data : data?.data ?? data?.staff ?? data?.users ?? []
  },

  async getStaffMember(id) {
    return api.get(`staff/${id}`)
  },

  async createStaff(payload) {
    return api.post('staff', payload)
  },

  async updateStaff(id, payload) {
    return api.patch(`staff/${id}`, payload)
  },

  async deleteStaff(id) {
    return api.delete(`staff/${id}`)
  },
}
