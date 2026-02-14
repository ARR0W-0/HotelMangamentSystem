export function getStatusBadge(status) {
  if (!status) return 'secondary'
  const map = {
    available: 'success',
    occupied: 'danger',
    cleaning: 'warning',
    maintenance: 'secondary',
    reserved: 'info',
    confirmed: 'info',
    'checked-in': 'success',
    'checked-out': 'secondary',
    cancelled: 'danger',
    pending: 'warning',
    'in-progress': 'info',
    completed: 'success',
  }
  return map[String(status).toLowerCase()] || 'secondary'
}

