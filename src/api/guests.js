import { api } from './client.js'


const normalizeGuest = (guest) => {
  if (!guest || typeof guest !== 'object') {
    return {
      id: crypto.randomUUID?.() ?? Math.random().toString(36).slice(2),
      name: 'Guest',
      email: '',
      phone: '',
      firstName: '',
      lastName: '',
      idType: '',
      idNumber: '',
      passportNumber: '',
      nationality: '',
      visits: 0,
    }
  }

  const firstName = guest.firstName ?? guest.FirstName ?? ''
  const lastName = guest.lastName ?? guest.LastName ?? ''
  const fallbackName = [firstName, lastName].filter(Boolean).join(' ').trim() || guest.email || 'Guest'
  const name = guest.name ?? fallbackName

  return {
    id: guest.id ?? guest.Id ?? crypto.randomUUID?.() ?? Math.random().toString(36).slice(2),
    name,
    firstName,
    lastName,
    email: guest.email ?? guest.Email ?? '',
    phone: guest.phone ?? guest.Phone ?? '',
    nationality: guest.nationality ?? guest.Nationality ?? '',
    idType: guest.identificationType ?? guest.IdentificationType ?? guest.idType ?? '',
    idNumber: guest.identificationNumber ?? guest.IdentificationNumber ?? guest.idNumber ?? '',
    passportNumber: guest.passportNumber ?? guest.PassportNumber ?? '',
    visits: guest.visits ?? guest.Visits ?? 0,
  }
}

export const guestsApi = {
  async getGuests() {
    const data = await api.get('guests')
    const list = Array.isArray(data) ? data : data?.data ?? data?.guests ?? []
    return list.map(normalizeGuest)
  },

  async getGuest(id) {
    const data = await api.get(`guests/${id}`)
    return normalizeGuest(data?.data ?? data)
  },

  async createGuest(payload) {
    return api.post('guests', payload)
  },

  async updateGuest(id, payload) {
    return api.patch(`guests/${id}`, payload)
  },
}
