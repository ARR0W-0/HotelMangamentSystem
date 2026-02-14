import { api } from './client.js'

function normalizeStatus(rawStatus) {
  if (rawStatus == null) return rawStatus
  const value = String(rawStatus)
  if (value === 'CheckedIn') return 'checked-in'
  if (value === 'CheckedOut') return 'checked-out'
  return value.toLowerCase()
}

export const bookingsApi = {
  async getBookings(params = {}) {
    const basePath = 'api/v1/reservations'
    const search = new URLSearchParams(params).toString()
    const path = search ? `${basePath}?${search}` : basePath
    const data = await api.get(path)
    const list = Array.isArray(data) ? data : data?.data ?? data?.bookings ?? []
    return list.map((booking) => ({
      id: booking.id,
      guestId: booking.guestId,
      roomId: booking.roomId,
      checkIn: booking.checkIn ?? booking.checkInDate,
      checkOut: booking.checkOut ?? booking.checkOutDate,
      status: normalizeStatus(booking.status),
      adults: booking.adults,
      children: booking.children,
      totalAmount: booking.totalAmount ?? 0,
      paidAmount: booking.paidAmount ?? booking.totalAmount ?? 0,
      specialRequests: booking.specialRequests ?? '',
    }))
  },

  async getBooking(id) {
    return api.get(`api/v1/reservations/${id}`)
  },

  async createBooking(payload) {
    const data = await api.post('api/v1/reservations', payload)
    const booking = data?.data ?? data
    return {
      id: booking.id,
      guestId: booking.guestId,
      roomId: booking.roomId,
      checkIn: booking.checkIn ?? booking.checkInDate,
      checkOut: booking.checkOut ?? booking.checkOutDate,
      status: normalizeStatus(booking.status),
      adults: booking.adults,
      children: booking.children,
      totalAmount: booking.totalAmount ?? 0,
      paidAmount: booking.paidAmount ?? booking.totalAmount ?? 0,
      specialRequests: booking.specialRequests ?? '',
    }
  },

  async updateBooking(id, payload) {
    return api.patch(`api/v1/reservations/${id}`, payload)
  },

  async updateBookingStatus(id, status) {
    return api.patch(`api/v1/reservations/${id}`, { status })
  },
}
