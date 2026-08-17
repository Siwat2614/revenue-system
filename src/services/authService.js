import { callApi } from './api'
import { getToken, setToken, clearToken } from './authToken'

export {
  getToken,
  isLoggedIn,
  onAuthExpired,
  isSessionInvalidMessage,
  NO_SESSION_MESSAGE,
  SESSION_EXPIRED_MESSAGE,
} from './authToken'

export async function login(password) {
  const result = await callApi('login', { password })
  setToken(result.token)
  return result
}

export async function logout() {
  // ต้องเรียก backend logout "ก่อน" ล้าง token ในเครื่อง — callApi แนบ auth_token ปัจจุบันให้อัตโนมัติ
  // เสมอ ถ้าล้าง token ก่อนแล้วค่อยเรียก จะไม่มี token ส่งไปให้ server ลบ session ได้ถูกต้อง
  try {
    // backend logout เป็นแค่ทางเลือกเสริม (ลบ token ฝั่ง server) — ไม่ block การ logout ฝั่ง frontend
    // ไม่ว่าผลลัพธ์จะเป็นอย่างไร (เช่น token หมดอายุไปแล้วพอดี) local state ต้องถูกล้างเสมอ
    if (getToken()) {
      await callApi('logout', {})
    }
  } catch {
    // เพิกเฉย — ไม่มีผลต่อ frontend logout
  } finally {
    clearToken()
  }
}
