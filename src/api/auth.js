import { api } from './client.js'

export const authApi = {
  async login(username, password) {
    const data = await api.post('auth/login', { username, password })
    return data
  },

  async logout() {
    try {
      await api.post('auth/logout')
    } catch {
      // ignore; client will clear session anyway
    }
  },

  async getMe() {
    const data = await api.get('auth/me')
    return data
  },
}
