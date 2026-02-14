import { api } from './client.js'

export const bookingsApi = {
  async getBookings(params = {}) {
    const search = new URLSearchParams(params).toString()
    const basePath = 'reservations'
    const path = search ? `${basePath}?${search}` : basePath
    const data = await api.get(path)
    return Array.isArray(data) ? data : data?.data ?? data?.bookings ?? []
  },

  async getBooking(id) {
    return api.get(`reservations/${id}`)
  },

  async createBooking(payload) {
    return api.post('reservations', payload)
  },

  async updateBooking(id, payload) {
    return api.patch(`reservations/${id}`, payload)
  },

  async updateBookingStatus(id, status) {
    return api.patch(`reservations/${id}`, { status })
  },

  async cancelBooking(id) {
    return api.post(`reservations/${id}/cancel`)
  },

  async deleteBooking(id) {
    return api.delete(`reservations/${id}`)
  },
}
