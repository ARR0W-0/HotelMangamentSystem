import { api } from './client.js'

function normalizeStatus(rawStatus) {
  if (rawStatus == null) return rawStatus
  const value = String(rawStatus)
  if (value === 'CheckedIn') return 'checked-in'
  if (value === 'CheckedOut') return 'checked-out'
  return value.toLowerCase()
}


export const roomsApi = {
  async getRooms() {
    const data = await api.get('api/v1/rooms')
    const list = Array.isArray(data) ? data : data?.data ?? data?.rooms ?? []
    return list.map((room) => ({
      id: room.id,
      number: room.roomNumber ?? room.number,
      floor: room.floor,
      typeId: room.roomTypeId ?? room.typeId,
      status: normalizeStatus(room.status),
      baseRate: room.baseRate,
    }))
  },

  async getRoom(id) {
    return api.get(`api/v1/rooms/${id}`)
  },

  async getRoomTypes() {
    const data = await api.get('api/v1/room-types')
    const list = Array.isArray(data) ? data : data?.data ?? data?.roomTypes ?? []
    return list.map((type) => ({
      id: type.id,
      name: type.name,
      price: type.price,
      maxOccupancy: type.maxOccupancy,
    }))
  },

  async createRoom(payload) {
    const data = await api.post('api/v1/rooms', payload)
    const room = data?.data ?? data
    return {
      id: room.id,
      number: room.roomNumber ?? room.number,
      floor: room.floor,
      typeId: room.roomTypeId ?? room.typeId,
      status: normalizeStatus(room.status),
      baseRate: room.baseRate,
    }
  },

  async updateRoom(id, payload) {
    return api.patch(`api/v1/rooms/${id}`, payload)
  },

  async updateRoomStatus(id, status) {
    return api.patch(`api/v1/rooms/${id}`, { status })
  },
}
