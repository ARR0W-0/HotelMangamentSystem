export function getStatusBadge(status) {
  if (!status) return 'secondary'
  const map = {
    available: 'success',
    confirmed: 'success',
    occupied: 'danger',
    cleaning: 'warning',
    'checked-in': 'info',
  }
  return map[status.toLowerCase()] || 'secondary'
}

