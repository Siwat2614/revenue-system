import { hasRequiredSlipFields } from './slipParser.js'

/**
 * slipVerificationService.js
 * ตรวจสอบ "ความพร้อม/ความน่าเชื่อถือของข้อมูลที่ OCR อ่านได้" ก่อนบันทึกรายการ
 *
 * สำคัญ: ระบบนี้ไม่มี official bank API ให้ตรวจสอบยอดเงินเข้าจริงกับธนาคาร
 * การตรวจสอบทั้งหมดในไฟล์นี้เป็นการตรวจ "ความครบถ้วน/ความสมเหตุสมผลของข้อมูลที่ parser อ่านได้"
 * เท่านั้น — ห้ามตีความหรือสื่อสารว่าเป็นการ "ยืนยันกับธนาคาร" หรือ "พิสูจน์ว่าสลิปจริง/ปลอม"
 *
 * สถานะที่คืน:
 *   'verified'            — ข้อมูลที่ parser อ่านได้ครบถ้วน/สมเหตุสมผลพอที่จะบันทึกอัตโนมัติ
 *   'manual_confirmation' — อ่าน amount/date ได้ (บันทึกได้ตาม backend contract) แต่ข้อมูลประกอบ
 *                           (ธนาคาร/เลขอ้างอิง/วันที่) ไม่ครบหรือดูผิดปกติพอที่จะมั่นใจอัตโนมัติ
 *                           ต้องให้ผู้ใช้ตรวจสอบ Mobile Banking เองแล้วยืนยัน
 *   'invalid'             — อ่าน amount หรือ date (ฟิลด์บังคับของ backend) ไม่ได้ ห้ามบันทึกไม่ว่ากรณีใด
 */

const MAX_FUTURE_DAYS = 1 // อนุโลมความคลาดเคลื่อนของ timezone เล็กน้อย
const MAX_PAST_YEARS = 2 // วันที่เก่ากว่านี้มาก มักมาจากการอ่านปีผิด (เช่น พ.ศ./ค.ศ. สลับ)

function isDateReasonable(dateStr) {
  if (!dateStr) return false
  const parsed = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return false

  const now = new Date()
  const maxFuture = new Date(now)
  maxFuture.setDate(maxFuture.getDate() + MAX_FUTURE_DAYS)

  const minPast = new Date(now)
  minPast.setFullYear(minPast.getFullYear() - MAX_PAST_YEARS)

  return parsed <= maxFuture && parsed >= minPast
}

/**
 * ตรวจสอบข้อมูลสลิปที่ parser อ่านได้ คืน { status, reasons, checks }
 * @param {ReturnType<import('./slipParser').parseSlipText>} parsedData
 */
export function verifySlip(parsedData) {
  console.log('[SLIP VERIFY] parsed:', parsedData)

  const checks = {
    hasAmount: typeof parsedData?.amount === 'number' && Number.isFinite(parsedData.amount) && parsedData.amount > 0,
    hasDate: typeof parsedData?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsedData.date),
    dateReasonable: isDateReasonable(parsedData?.date),
    hasBank: Boolean(parsedData?.bank),
    hasReferenceNumber: Boolean(parsedData?.reference_number),
    hasPayerName: Boolean(parsedData?.payer_name),
  }

  const result = { status: 'invalid', reasons: [], checks }

  // ฟิลด์บังคับของ backend (createTransferTransaction_): amount > 0 และ date รูปแบบ YYYY-MM-DD
  // ใช้ hasRequiredSlipFields จาก slipParser.js เป็นแหล่งความจริงเดียวกัน ไม่ประกาศเงื่อนไขซ้ำ
  if (!hasRequiredSlipFields(parsedData)) {
    if (!checks.hasAmount) result.reasons.push('อ่านจำนวนเงินจากสลิปไม่ได้')
    if (!checks.hasDate) result.reasons.push('อ่านวันที่จากสลิปไม่ได้')
    result.status = 'invalid'
    console.log('[SLIP VERIFY] result:', result)
    return result
  }

  if (!checks.dateReasonable) {
    result.reasons.push('วันที่ในสลิปดูผิดปกติ (อนาคตหรือเก่าเกินไป)')
  }
  if (!checks.hasBank) {
    result.reasons.push('ไม่พบชื่อธนาคารในสลิป')
  }
  if (!checks.hasReferenceNumber) {
    result.reasons.push('ไม่พบเลขที่อ้างอิงในสลิป')
  }

  // ต้องผ่านทุกเช็คเสริมจึงจะถือว่า "ข้อมูลครบพอ" ให้บันทึกอัตโนมัติโดยไม่ต้องให้ผู้ใช้ยืนยันเอง
  const allSupplementaryChecksPass = checks.dateReasonable && checks.hasBank && checks.hasReferenceNumber

  result.status = allSupplementaryChecksPass ? 'verified' : 'manual_confirmation'

  if (result.status === 'manual_confirmation') {
    console.log('[SLIP VERIFY] manual confirmation:', result.reasons)
  }
  console.log('[SLIP VERIFY] result:', result)
  return result
}
