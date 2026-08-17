/**
 * authToken.js
 * Token storage ล้วน ๆ ไม่ import service อื่น (กัน circular import กับ api.js ซึ่งต้องอ่าน token
 * ทุกครั้งที่เรียก API) — authService.js (login/logout จริง) และ api.js ต่างก็ import จากไฟล์นี้
 */

const TOKEN_KEY = 'auth_token'
const AUTH_EXPIRED_EVENT = 'auth-expired'

// ข้อความ error 2 แบบจาก backend ที่หมายถึง "session ใช้ไม่ได้แล้ว" ต้อง logout + กลับหน้า Login
// (ต่างจาก error ทั่วไปอื่น ๆ ที่แค่ต้องแสดงข้อความให้ผู้ใช้เห็นเฉย ๆ ไม่ต้อง logout)
export const NO_SESSION_MESSAGE = 'กรุณาเข้าสู่ระบบก่อน'
export const SESSION_EXPIRED_MESSAGE = 'Session หมดอายุ กรุณาเข้าสู่ระบบใหม่'

export function isSessionInvalidMessage(message) {
  return message === NO_SESSION_MESSAGE || message === SESSION_EXPIRED_MESSAGE
}

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  sessionStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  sessionStorage.removeItem(TOKEN_KEY)
}

export function isLoggedIn() {
  return Boolean(getToken())
}

/**
 * ให้ AuthContext subscribe เหตุการณ์ "session ใช้ไม่ได้แล้ว" (ตรวจพบตอนเรียก API ใด ๆ) โดยไม่ต้องให้
 * api.js ผูกกับ React/React Router โดยตรง — ใช้ window event ธรรมดา เป็น pub/sub แบบเบาที่สุด
 */
export function onAuthExpired(handler) {
  window.addEventListener(AUTH_EXPIRED_EVENT, handler)
  return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handler)
}

export function emitAuthExpired() {
  window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
}
