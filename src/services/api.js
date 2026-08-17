const API_URL = import.meta.env.VITE_API_URL

class ApiError extends Error {
  constructor(message) {
    super(message)
    this.name = 'ApiError'
  }
}

/**
 * เรียก Google Apps Script Web App
 * ใช้ POST + text/plain เพื่อหลีกเลี่ยง CORS preflight ที่ Apps Script ไม่รองรับ
 *
 * debugLabel (ถ้าระบุ): log request/response ดิบลง console เพื่อ debug เช่น '[DELETE BUSINESS]'
 * ข้อความ error ที่โยนออกไปเป็นข้อความจริงจาก Backend (json.message) เสมอ ไม่ใช่ข้อความ generic
 * ที่ถูกเขียนทับ — ผู้เรียก (service/page) มีหน้าที่แสดง err.message ตรง ๆ ให้ผู้ใช้เห็น
 */
export async function callApi(action, data = {}, { debugLabel } = {}) {
  if (!API_URL) {
    throw new ApiError(
      'ยังไม่ได้ตั้งค่า VITE_API_URL กรุณาตั้งค่าใน .env (ดู SETUP.md)',
    )
  }

  if (debugLabel) {
    console.log(`[${debugLabel}] request:`, { action, data })
  }

  let response
  try {
    response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, data }),
    })
  } catch (err) {
    if (debugLabel) {
      console.log(`[${debugLabel}] network error:`, err)
    }
    throw new ApiError('ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้ กรุณาตรวจสอบอินเทอร์เน็ต')
  }

  if (debugLabel) {
    console.log(`[${debugLabel}] response:`, response)
  }

  if (!response.ok) {
    throw new ApiError('เซิร์ฟเวอร์ตอบกลับผิดพลาด กรุณาลองใหม่อีกครั้ง')
  }

  let json
  try {
    json = await response.json()
  } catch (err) {
    if (debugLabel) {
      console.log(`[${debugLabel}] JSON parse error:`, err)
    }
    throw new ApiError('ไม่สามารถอ่านข้อมูลจากเซิร์ฟเวอร์ได้')
  }

  if (debugLabel) {
    console.log(`[${debugLabel}] response JSON:`, json)
  }

  if (!json.success) {
    // แสดงข้อความจริงจาก Backend (json.message) ตรง ๆ ห้ามเขียนทับด้วยข้อความ generic
    throw new ApiError(json.message || 'เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ')
  }

  return json.data
}

export { ApiError }
