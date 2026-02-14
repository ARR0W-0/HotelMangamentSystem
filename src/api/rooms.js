import { api } from './client.js'


export const roomsApi = {
  async getRooms() {
    const data = await api.get('rooms')
    return Array.isArray(data) ? data : data?.data ?? data?.rooms ?? []
  },

  async getRoom(id) {
    return api.get(`rooms/${id}`)
  },

  async getRoomTypes() {
    const data = await api.get('room-types')
    return Array.isArray(data) ? data : data?.data ?? data?.roomTypes ?? []
  },

  async createRoomType(payload) {
    return api.post('room-types', payload)
  },

  async updateRoomType(id, payload) {
    return api.patch(`room-types/${id}`, payload)
  },

  async deleteRoomType(id) {
    return api.delete(`room-types/${id}`)
  },

  async updateRoom(id, payload) {
    return api.patch(`rooms/${id}`, payload)
  },

  async updateRoomStatus(id, status) {
    return api.patch(`rooms/${id}`, { status })
  },

  async createRoom(payload) {
    return api.post('rooms', payload)
  },

  async deleteRoom(id) {
    return api.delete(`rooms/${id}`)
  },

  async resetHotel() {
    return api.post('admin/cleanup/reset-hotel')
  },
}
