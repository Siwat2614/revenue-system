import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { isLoggedIn, login as loginRequest, logout as logoutRequest, onAuthExpired } from '../services/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [authenticated, setAuthenticated] = useState(() => isLoggedIn())

  useEffect(() => {
    // เมื่อ api.js ตรวจพบว่า session ใช้ไม่ได้แล้ว (ไม่มี token / token ผิด / token หมดอายุ) ระหว่าง
    // เรียก API ใด ๆ ก็ตาม ให้ล้าง authentication state ทันทีเพื่อพากลับหน้า Login
    return onAuthExpired(() => setAuthenticated(false))
  }, [])

  const login = useCallback(async (password) => {
    await loginRequest(password)
    setAuthenticated(true)
  }, [])

  const logout = useCallback(async () => {
    await logoutRequest()
    setAuthenticated(false)
  }, [])

  return (
    <AuthContext.Provider value={{ authenticated, login, logout }}>{children}</AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth ต้องถูกใช้ภายใน AuthProvider')
  return ctx
}
