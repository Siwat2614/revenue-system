/**
 * ระบบนี้ออกแบบไว้สำหรับผู้ใช้คนเดียว ไม่มีหน้า Login/เลือกผู้ใช้อีกต่อไป
 * แต่ Backend (Google Sheets) ยังเก็บ created_by ในทุก Transaction/Business เพื่อ audit trail
 * จึงกำหนดค่าคงที่นี้ให้ Frontend ส่งไปโดยอัตโนมัติ ไม่ต้องให้ผู้ใช้เลือก
 */
export const CREATED_BY = 'OWNER'
