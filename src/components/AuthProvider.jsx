import { useState } from 'react'
import { AuthContext } from '../context/AuthContext'
import { authApi } from '../api/auth.js'

const STORAGE_KEY = 'currentUser'

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    const stored = sessionStorage.getItem(STORAGE_KEY)
    if (!stored) return null
    try {
      return JSON.parse(stored)
    } catch {
      sessionStorage.removeItem(STORAGE_KEY)
      return null
    }
  })

  /** Login: uses API to authenticate with username/password. */
  const login = async (identifier, password) => {
    const trimmedIdentifier = identifier.trim()
    const trimmedPass = password.trim()
    try {
      const data = await authApi.login(trimmedIdentifier, trimmedPass)
      // Handle different response structures
      if (data?.data) {
        // Response wrapped in ApiResponse { data: { accessToken, user } }
        const { accessToken, user } = data.data
        const toStore = { ...user, token: accessToken }
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(toStore))
        setCurrentUser(toStore)
        return toStore
      }
      // Legacy format: { user, token }
      const user = data?.user ?? data
      const token = data?.accessToken ?? data?.token ?? user?.token
      const toStore = token ? { ...user, token } : user
      if (toStore?.id != null) {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(toStore))
        setCurrentUser(toStore)
        return toStore
      }
      return null
    } catch (err) {
      console.error('Login failed:', err)
      return null
    }
  }

  const logout = async () => {
    try {
      await authApi.logout()
    } catch {
      // ignore
    }
    sessionStorage.removeItem(STORAGE_KEY)
    setCurrentUser(null)
  }

  return (
    <AuthContext.Provider value={{ currentUser, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}