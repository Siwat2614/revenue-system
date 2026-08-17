import Tesseract from 'tesseract.js'

/**
 * OCR ทั้งหมดทำงานในเบราว์เซอร์ของผู้ใช้ด้วย Tesseract.js — ไม่มีการส่งรูปสลิปไปยัง
 * บริการ OCR ภายนอกหรือ Backend ใด ๆ ทั้งสิ้น ไม่ต้องใช้ API Key และไม่มีค่าใช้จ่าย
 *
 * หมายเหตุ: การใช้งานครั้งแรกในเครื่อง/เบราว์เซอร์นั้น Tesseract.js จะดาวน์โหลด
 * ไฟล์ภาษา (traineddata) จาก CDN สาธารณะแบบฟรีมาเก็บไว้ในเครื่อง (cache) ครั้งเดียว
 * ครั้งต่อไปจะไม่ต้องโหลดซ้ำ
 */

/**
 * อ่านข้อมูลจากรูปสลิปด้วย Tesseract.js แล้วแกะข้อมูลที่ต้องการด้วย heuristic parser
 * @param {File} imageFile
 * @param {(progress: number, phase: string) => void} onProgress ค่า progress 0-1
 * @returns {Promise<{amount:number|null,date:string|null,time:string|null,bank:string|null,payer_name:string|null,reference_number:string|null}>}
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

  if (!text || !text.trim()) {
    throw new Error('ไม่สามารถอ่านข้อมูลจากสลิปได้\n\nกรุณากรอกข้อมูลด้วยตนเอง')
  }

  return parseSlipText(text)
}

/**
 * แกะข้อมูลจากข้อความสลิปด้วย regex/heuristic
 * ถ้าหาไม่พบให้เป็น null เสมอ — ห้ามเดาค่า
 */
export function parseSlipText(text) {
  const result = {
    amount: null,
    date: null,
    time: null,
    bank: null,
    payer_name: null,
    reference_number: null,
  }

  const amountMatch = text.match(/(?:จำนวน|Amount|บาท|THB)[^\d]{0,10}([\d,]+\.\d{2}|[\d,]+)/i)
  if (amountMatch) {
    result.amount = parseFloat(amountMatch[1].replace(/,/g, ''))
  } else {
    // สลิปหลายแบบไม่มีคำว่า "จำนวน" กำกับ แต่มีรูปแบบเลขทศนิยม 2 ตำแหน่งเด่นชัด เช่น 850.00
    const fallbackAmount = text.match(/\b(\d{1,3}(?:,\d{3})*\.\d{2})\b/)
    if (fallbackAmount) result.amount = parseFloat(fallbackAmount[1].replace(/,/g, ''))
  }

  const dateMatch = text.match(/(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})/)
  if (dateMatch) {
    const day = dateMatch[1].padStart(2, '0')
    const month = dateMatch[2].padStart(2, '0')
    let year = dateMatch[3]
    if (year.length === 2) year = `20${year}`
    if (parseInt(year, 10) > 2500) year = String(parseInt(year, 10) - 543) // พ.ศ. -> ค.ศ.
    result.date = `${year}-${month}-${day}`
  }

  const timeMatch = text.match(/(\d{1,2}):(\d{2})(?::\d{2})?/)
  if (timeMatch) {
    result.time = `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`
  }

  const bankPatterns = [
    ['KBank', /กสิกร|KBank|KASIKORN/i],
    ['SCB', /ไทยพาณิชย์|SCB/i],
    ['BBL', /กรุงเทพ|Bangkok Bank|BBL/i],
    ['Krungsri', /กรุงศรี|Krungsri/i],
    ['Krungthai', /กรุงไทย|Krungthai|KTB/i],
    ['TTB', /ทหารไทยธนชาต|TTB/i],
    ['GSB', /ออมสิน|GSB/i],
    ['PromptPay', /PromptPay|พร้อมเพย์/i],
  ]
  for (const [label, pattern] of bankPatterns) {
    if (pattern.test(text)) {
      result.bank = label
      break
    }
  }

  const refMatch = text.match(/(?:เลขที่รายการ|Ref(?:erence)?\s*(?:No)?\.?|รหัสอ้างอิง)[^\w]{0,5}([A-Za-z0-9]{6,})/i)
  if (refMatch) {
    result.reference_number = refMatch[1]
  }

  return result
}
