import { api } from './client.js'


export const authApi = {
  async login(username, password) {
    const data = await api.post('api/v1/auth/login', {
      username,
      email: username,
      password,
    })

    const user = data?.user ?? data
    const token = data?.accessToken ?? data?.token ?? user?.token
    return token ? { user, token } : user
  },

  async logout() {
    try {
      await api.post('api/v1/auth/logout')
    } catch {
      // ignore; client will clear session anyway
    }
  },

  async getMe() {
    const data = await api.get('api/v1/auth/me')
    return data
  },
}
