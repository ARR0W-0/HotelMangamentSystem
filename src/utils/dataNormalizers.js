const toNumber = (value, fallback = 0) => {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : fallback
}

const normalizeStatus = (value) => {
  if (value == null) return 'pending'

  const raw = value.toString().trim().toLowerCase()
  if (!raw) return 'pending'

  const lookup = {
    checkedin: 'checked-in',
    'checked-in': 'checked-in',
    checkedout: 'checked-out',
    'checked-out': 'checked-out',
    cancelled: 'cancelled',
    canceled: 'cancelled',
    confirmed: 'confirmed',
    pending: 'pending',
  }

  const normalized = raw.replace(/[_\s]/g, '-')
  return lookup[normalized] ?? lookup[raw] ?? normalized
}

export const normalizeGuest = (guest = {}) => {
  const firstName = guest?.firstName?.trim() ?? guest?.FirstName?.trim() ?? ''
  const lastName = guest?.lastName?.trim() ?? guest?.LastName?.trim() ?? ''
  const fullName = [firstName, lastName].filter(Boolean).join(' ')

  return {
    id: guest?.id ?? guest?.guestId ?? '',
    name: guest?.name ?? (fullName || guest?.email || 'Guest'),
    email: guest?.email ?? guest?.Email ?? '',
    phone: guest?.phone ?? guest?.phoneNumber ?? guest?.Phone ?? '',
    nationality: guest?.nationality ?? guest?.Nationality ?? '',
    idType: guest?.identificationType ?? guest?.IdentificationType ?? guest?.idType ?? '',
    idNumber: guest?.identificationNumber ?? guest?.IdentificationNumber ?? guest?.idNumber ?? '',
    passportNumber: guest?.passportNumber ?? guest?.PassportNumber ?? '',
  }
}

export const normalizeRoom = (room = {}) => ({
  id: room?.id ?? room?.roomId ?? '',
  number: room?.roomNumber ?? room?.number ?? '',
  floor: toNumber(room?.floor, 0),
  typeId: (room?.roomTypeId ?? room?.typeId ?? '').toString(),
  status: (room?.status ?? 'available').toString().toLowerCase(),
  baseRate: toNumber(room?.baseRate ?? room?.price, 0),
})

export const normalizeRoomType = (roomType = {}) => ({
  id: (roomType?.id ?? roomType?.roomTypeId ?? '').toString(),
  name: roomType?.name ?? 'Type',
  price: toNumber(roomType?.price ?? roomType?.baseRate, 0),
})

export const normalizeBooking = (booking = {}) => ({
  id: booking?.id ?? booking?.bookingId ?? '',
  guestId: booking?.guestId ?? booking?.guest?.id ?? booking?.guestID ?? '',
  roomId: booking?.roomId ?? booking?.room?.id ?? booking?.roomID ?? '',
  checkIn: booking?.checkIn ?? booking?.checkInDate ?? booking?.checkInAt ?? '',
  checkOut: booking?.checkOut ?? booking?.checkOutDate ?? booking?.checkOutAt ?? '',
  status: normalizeStatus(booking?.status),
  adults: toNumber(booking?.adults ?? booking?.adultsCount, 0),
  children: toNumber(booking?.children ?? booking?.childrenCount, 0),
  totalAmount: toNumber(booking?.totalAmount ?? booking?.total, 0),
  paidAmount: toNumber(booking?.paidAmount ?? booking?.paid, 0),
  specialRequests: booking?.specialRequests ?? booking?.notes ?? '',
})

const formatDateKey = (value) => {
  if (!value) return ''
  if (typeof value === 'string') {
    return value.length >= 10 ? value.slice(0, 10) : value
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const normalizeAttendanceRecord = (record = {}) => {
  const dateValue = record?.date ?? record?.Date ?? ''
  const totalHoursValue = record?.totalHours ?? record?.TotalHours
  return {
    id: record?.id ?? record?.attendanceId ?? '',
    staffId: record?.staffId ?? record?.StaffId ?? '',
    date: formatDateKey(dateValue),
    clockIn: record?.clockIn ?? record?.ClockIn ?? record?.clockInTime ?? '',
    clockOut: record?.clockOut ?? record?.ClockOut ?? record?.clockOutTime ?? null,
    totalHours:
      totalHoursValue != null && totalHoursValue !== ''
        ? Number(totalHoursValue)
        : null,
    notes: record?.notes ?? record?.Notes ?? '',
  }
}
