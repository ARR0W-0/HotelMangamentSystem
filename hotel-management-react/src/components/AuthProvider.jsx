import { useState } from 'react'
import { AuthContext } from '../context/AuthContext'
import { authApi } from '../api/auth.js'

const STORAGE_KEY = 'currentUser'
const USE_API = Boolean(import.meta.env.VITE_API_URL?.trim())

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

  /** Login: returns Promise<user | null>. Use API when VITE_API_URL is set, else mock. */
  const login = async (username, password) => {
    const trimmedUser = username.trim()
    const trimmedPass = password.trim()

    if (USE_API) {
      try {
        const data = await authApi.login(trimmedUser, trimmedPass)
        const user = data?.user ?? data
        const token = data?.token ?? user?.token
        const userToStore = {
          id: user?.id,
          name: user?.fullName ?? user?.name,
          email: user?.email,
          role: user?.role,
          token,
        }
        if (userToStore?.id != null && userToStore?.role != null) {
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(userToStore))
          setCurrentUser(userToStore)
          return userToStore
        }
        return null
      } catch (err) {
        console.error('Login error:', err)
        return null
      }
    }

    // Mock login when no API URL
    let user = null
    if (trimmedUser === 'admin' && trimmedPass === 'admin123') {
      user = { id: 1, name: 'Heba Gnamat', role: 'admin' }
    } else if (trimmedUser === 'reception' && trimmedPass === '123') {
      user = { id: 2, name: 'Receptionist', role: 'reception' }
    } else if (trimmedUser === 'housekeeper' && trimmedPass === '123') {
      user = { id: 3, name: 'Housekeeper', role: 'housekeeper' }
    }
    if (user) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user))
      setCurrentUser(user)
    }
    return user
  }

  const logout = async () => {
    if (USE_API) {
      try {
        await authApi.logout()
      } catch {
        // ignore
      }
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