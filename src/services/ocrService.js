import Tesseract from 'tesseract.js'
import { parseSlipText, hasRequiredSlipFields } from './slipParser'

/**
 * OCR ทั้งหมดทำงานในเบราว์เซอร์ของผู้ใช้ด้วย Tesseract.js — ไม่มีการส่งรูปสลิปไปยัง
 * บริการ OCR ภายนอกหรือ Backend ใด ๆ ทั้งสิ้น ไม่ต้องใช้ API Key และไม่มีค่าใช้จ่าย
 *
 * หมายเหตุ: การใช้งานครั้งแรกในเครื่อง/เบราว์เซอร์นั้น Tesseract.js จะดาวน์โหลด
 * ไฟล์ภาษา (traineddata) จาก CDN สาธารณะแบบฟรีมาเก็บไว้ในเครื่อง (cache) ครั้งเดียว
 * ครั้งต่อไปจะไม่ต้องโหลดซ้ำ
 *
 * ตรรกะแกะข้อมูล (regex parser) อยู่ใน slipParser.js แยกต่างหาก เพื่อให้ทดสอบด้วย
 * plain Node ได้โดยไม่ต้องพึ่ง Tesseract.js — ดู scripts/test-slip-parser.mjs
 */

/**
 * อ่านข้อมูลจากรูปสลิปด้วย Tesseract.js แล้วแกะข้อมูลที่ต้องการด้วย heuristic parser
 * @param {File} imageFile
 * @param {(progress: number, phase: string) => void} onProgress ค่า progress 0-1
 * @returns {Promise<{amount:number|null,date:string|null,time:string,bank:string|null,payer_name:string,reference_number:string,description:string}>}
 */
export async function extractSlipData(imageFile, onProgress) {
  let text
  try {
    const result = await Tesseract.recognize(imageFile, 'tha+eng', {
      logger: (m) => {
        if (!onProgress) return
        if (m.status === 'loading tesseract core' || m.status === 'loading language traineddata' || m.status === 'initializing tesseract') {
          onProgress(0, 'loading')
        } else if (m.status === 'recognizing text') {
          onProgress(m.progress || 0, 'recognizing')
        }
      },
    })
    text = result.data.text
  } catch {
    throw new Error('ไม่สามารถอ่านข้อมูลจากสลิปได้\n\nกรุณากรอกข้อมูลด้วยตนเอง')
  }

  // Debug log ชั่วคราวไว้ตรวจสอบผล OCR จริงกับสลิปหลากหลายรูปแบบ — ลบออกได้เมื่อ parser เสถียรแล้ว
  console.log('[OCR] raw text:', text)

  if (!text || !text.trim()) {
    throw new Error('ไม่สามารถอ่านข้อมูลจากสลิปได้\n\nกรุณากรอกข้อมูลด้วยตนเอง')
  }

  const parsed = parseSlipText(text)

  console.log('[OCR] parsed:', parsed)

  return parsed
}

export { parseSlipText, hasRequiredSlipFields }
