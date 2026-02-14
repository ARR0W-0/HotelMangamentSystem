import { api } from './client.js'

/**
 * Guests REST API. Expects backend endpoints like:
 *   GET    /guests   -> list
 *   GET    /guests/:id -> single guest
 *   POST   /guests   -> create
 *   PATCH  /guests/:id -> update
 */

export const guestsApi = {
  async getGuests() {
    const data = await api.get('api/v1/guests')
    const list = Array.isArray(data) ? data : data?.data ?? data?.guests ?? []
    return list.map((guest) => ({
      id: guest.id,
      name: guest.name ?? `${guest.firstName ?? ''} ${guest.lastName ?? ''}`.trim(),
      email: guest.email,
      phone: guest.phone,
      nationality: guest.nationality ?? 'N/A',
      visits: guest.visits ?? 1,
    }))
  },

  async getGuest(id) {
    return api.get(`api/v1/guests/${id}`)
  },

  async createGuest(payload) {
    return api.post('api/v1/guests', payload)
  },

  async updateGuest(id, payload) {
    return api.patch(`api/v1/guests/${id}`, payload)
  },
}
