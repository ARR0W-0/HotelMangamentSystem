// Ported from original hotel-management-system-master/js/data.js into ES module form

export const users = [
  { id: 1, username: 'admin', password: 'admin123', name: 'John Smith', role: 'admin', email: 'admin@hotel.com', phone: '+1234567890' },
  { id: 2, username: 'reception', password: 'reception123', name: 'Sarah Johnson', role: 'reception', email: 'sarah@hotel.com', phone: '+1234567891' },
  { id: 3, username: 'housekeeper', password: 'housekeeper123', name: 'Maria Garcia', role: 'housekeeper', email: 'maria@hotel.com', phone: '+1234567892' },
  { id: 4, username: 'reception2', password: 'reception123', name: 'Mike Brown', role: 'reception', email: 'mike@hotel.com', phone: '+1234567893' },
  { id: 5, username: 'housekeeper2', password: 'housekeeper123', name: 'Lisa Chen', role: 'housekeeper', email: 'lisa@hotel.com', phone: '+1234567894' },
]

export const roomTypes = [
  { id: 1, name: 'Single', price: 80, maxOccupancy: 1 },
  { id: 2, name: 'Double', price: 120, maxOccupancy: 2 },
  { id: 3, name: 'Twin', price: 130, maxOccupancy: 2 },
  { id: 4, name: 'Suite', price: 250, maxOccupancy: 4 },
  { id: 5, name: 'Deluxe', price: 180, maxOccupancy: 3 },
  { id: 6, name: 'Family', price: 200, maxOccupancy: 5 },
]

export const rooms = [
  { id: 1, number: '101', floor: 1, typeId: 1, status: 'available', amenities: ['WiFi', 'TV', 'AC'] },
  { id: 2, number: '102', floor: 1, typeId: 2, status: 'occupied', amenities: ['WiFi', 'TV', 'AC', 'Mini Bar'] },
  { id: 3, number: '103', floor: 1, typeId: 2, status: 'cleaning', amenities: ['WiFi', 'TV', 'AC', 'Mini Bar'] },
  { id: 4, number: '104', floor: 1, typeId: 1, status: 'available', amenities: ['WiFi', 'TV', 'AC'] },
  { id: 5, number: '105', floor: 1, typeId: 3, status: 'occupied', amenities: ['WiFi', 'TV', 'AC', 'Balcony'] },
  { id: 6, number: '201', floor: 2, typeId: 4, status: 'available', amenities: ['WiFi', 'TV', 'AC', 'Mini Bar', 'Jacuzzi'] },
  { id: 7, number: '202', floor: 2, typeId: 5, status: 'maintenance', amenities: ['WiFi', 'TV', 'AC', 'Mini Bar', 'Balcony'] },
  { id: 8, number: '203', floor: 2, typeId: 5, status: 'occupied', amenities: ['WiFi', 'TV', 'AC', 'Mini Bar', 'Balcony'] },
  { id: 9, number: '204', floor: 2, typeId: 2, status: 'available', amenities: ['WiFi', 'TV', 'AC', 'Mini Bar'] },
  { id: 10, number: '205', floor: 2, typeId: 3, status: 'cleaning', amenities: ['WiFi', 'TV', 'AC', 'Balcony'] },
  { id: 11, number: '301', floor: 3, typeId: 6, status: 'available', amenities: ['WiFi', 'TV', 'AC', 'Mini Bar', 'Kitchen'] },
  { id: 12, number: '302', floor: 3, typeId: 4, status: 'occupied', amenities: ['WiFi', 'TV', 'AC', 'Mini Bar', 'Jacuzzi'] },
  { id: 13, number: '303', floor: 3, typeId: 5, status: 'available', amenities: ['WiFi', 'TV', 'AC', 'Mini Bar', 'Balcony'] },
  { id: 14, number: '304', floor: 3, typeId: 2, status: 'cleaning', amenities: ['WiFi', 'TV', 'AC', 'Mini Bar'] },
  { id: 15, number: '305', floor: 3, typeId: 1, status: 'available', amenities: ['WiFi', 'TV', 'AC'] },
]

export const guests = [
  { id: 1, name: 'Robert Wilson', email: 'robert@email.com', phone: '+1987654321', idType: 'Passport', idNumber: 'AB123456', nationality: 'USA', visits: 3 },
  { id: 2, name: 'Emily Davis', email: 'emily@email.com', phone: '+1987654322', idType: 'Driver License', idNumber: 'DL789012', nationality: 'Canada', visits: 1 },
  { id: 3, name: 'James Miller', email: 'james@email.com', phone: '+1987654323', idType: 'Passport', idNumber: 'CD345678', nationality: 'UK', visits: 5 },
  { id: 4, name: 'Jennifer Taylor', email: 'jennifer@email.com', phone: '+1987654324', idType: 'ID Card', idNumber: 'ID901234', nationality: 'Australia', visits: 2 },
  { id: 5, name: 'Michael Anderson', email: 'michael@email.com', phone: '+1987654325', idType: 'Passport', idNumber: 'EF567890', nationality: 'Germany', visits: 1 },
]

export const bookings = [
  { id: 1001, guestId: 1, roomId: 2, checkIn: '2026-01-08', checkOut: '2026-01-12', status: 'checked-in', adults: 2, children: 0, totalAmount: 480, paidAmount: 480, specialRequests: 'Late checkout requested' },
  { id: 1002, guestId: 2, roomId: 5, checkIn: '2026-01-09', checkOut: '2026-01-11', status: 'checked-in', adults: 2, children: 0, totalAmount: 260, paidAmount: 260, specialRequests: '' },
  { id: 1003, guestId: 3, roomId: 8, checkIn: '2026-01-07', checkOut: '2026-01-14', status: 'checked-in', adults: 2, children: 1, totalAmount: 1260, paidAmount: 1000, specialRequests: 'Extra pillows' },
  { id: 1004, guestId: 4, roomId: 12, checkIn: '2026-01-10', checkOut: '2026-01-13', status: 'checked-in', adults: 3, children: 1, totalAmount: 750, paidAmount: 750, specialRequests: 'Anniversary celebration' },
  { id: 1005, guestId: 5, roomId: 6, checkIn: '2026-01-11', checkOut: '2026-01-15', status: 'confirmed', adults: 2, children: 0, totalAmount: 1000, paidAmount: 500, specialRequests: '' },
  { id: 1006, guestId: 1, roomId: 11, checkIn: '2026-01-12', checkOut: '2026-01-14', status: 'confirmed', adults: 4, children: 1, totalAmount: 400, paidAmount: 200, specialRequests: 'Baby crib needed' },
  { id: 1007, guestId: 2, roomId: 1, checkIn: '2026-01-10', checkOut: '2026-01-11', status: 'confirmed', adults: 1, children: 0, totalAmount: 80, paidAmount: 80, specialRequests: '' },
]

export const housekeepingTasks = [
  { id: 1, roomId: 3, assignedTo: 3, status: 'pending', priority: 'normal', notes: 'Standard cleaning', createdAt: '2026-01-10 08:00' },
  { id: 2, roomId: 10, assignedTo: 3, status: 'in-progress', priority: 'urgent', notes: 'Guest checking in at 2 PM', createdAt: '2026-01-10 09:00' },
  { id: 3, roomId: 14, assignedTo: 5, status: 'pending', priority: 'normal', notes: 'Deep cleaning required', createdAt: '2026-01-10 08:30' },
  { id: 4, roomId: 7, assignedTo: 5, status: 'completed', priority: 'normal', notes: 'Maintenance check after repair', createdAt: '2026-01-10 07:00' },
  { id: 5, roomId: 4, assignedTo: 3, status: 'pending', priority: 'normal', notes: 'Regular turnover', createdAt: '2026-01-10 10:00' },
]

export const attendance = [
  { id: 1, oderId: 2, date: '2026-01-10', clockIn: '08:00', clockOut: null, totalHours: null },
  { id: 2, oderId: 3, date: '2026-01-10', clockIn: '07:30', clockOut: null, totalHours: null },
  { id: 3, oderId: 4, date: '2026-01-10', clockIn: '14:00', clockOut: null, totalHours: null },
  { id: 4, oderId: 5, date: '2026-01-10', clockIn: '07:45', clockOut: null, totalHours: null },
  { id: 5, oderId: 2, date: '2026-01-09', clockIn: '08:00', clockOut: '16:30', totalHours: 8.5 },
  { id: 6, oderId: 3, date: '2026-01-09', clockIn: '07:30', clockOut: '15:30', totalHours: 8 },
  { id: 7, oderId: 4, date: '2026-01-09', clockIn: '14:00', clockOut: '22:00', totalHours: 8 },
  { id: 8, oderId: 5, date: '2026-01-09', clockIn: '07:45', clockOut: '16:00', totalHours: 8.25 },
]

export function getRoomType(typeId) {
  return roomTypes.find((t) => t.id === typeId)
}

export function getGuest(guestId) {
  return guests.find((g) => g.id === guestId)
}

export function getRoom(roomId) {
  return rooms.find((r) => r.id === roomId)
}

export function getUser(userId) {
  return users.find((u) => u.id === userId)
}

export function getRoomsByStatus(status) {
  return rooms.filter((r) => r.status === status)
}

export function getTodayBookings(type) {
  const today = '2026-01-10'
  if (type === 'checkin') {
    return bookings.filter((b) => b.checkIn === today && b.status === 'confirmed')
  }
  if (type === 'checkout') {
    return bookings.filter((b) => b.checkOut === today && b.status === 'checked-in')
  }
  return []
}

export function getTasksByUser(userId) {
  return housekeepingTasks.filter((t) => t.assignedTo === userId)
}

export function calculateRevenue(period) {
  const revenues = {
    today: 1250,
    week: 8750,
    month: 35000,
  }
  return revenues[period] || 0
}

export function formatCurrency(amount) {
  return `$${amount.toLocaleString()}`
}

export function formatDate(dateStr) {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

