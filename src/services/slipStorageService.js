import { callApi } from './api'

/**
 * อัปโหลดรูปสลิปไปเก็บที่ Google Drive ของผู้ใช้ผ่าน Google Apps Script (ทางเลือก)
 * ไม่เกี่ยวข้องกับ OCR — OCR ทำงานในเบราว์เซอร์ทั้งหมดแล้วด้วย Tesseract.js
 * ถ้าไม่ได้ตั้งค่า Drive folder ไว้ backend จะคืนค่า slip_url เป็นค่าว่าง และ Transaction ยังบันทึกได้ตามปกติ
 */
export async function uploadSlipImage(businessId, file) {
  const base64 = await fileToBase64(file)
  const result = await callApi('uploadSlip', {
    business_id: businessId,
    image_base64: base64,
    mime_type: file.type,
    file_name: file.name,
  })
  return result.slip_url || ''
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result
      resolve(result.substring(result.indexOf(',') + 1))
    }
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปได้'))
    reader.readAsDataURL(file)
  })
}
