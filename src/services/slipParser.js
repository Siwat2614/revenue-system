/**
 * slipParser.js
 * Parser ล้วน ๆ (ไม่ import Tesseract.js) แยกออกมาจาก ocrService.js เพื่อให้ทดสอบได้ด้วย
 * plain Node โดยไม่ต้องพึ่งเบราว์เซอร์/OCR engine จริง — ดู scripts/test-slip-parser.mjs
 *
 * หลักการ: ห้ามเดาข้อมูลที่ไม่มีในสลิป — ทุกฟิลด์ที่หาไม่พบต้องเป็น null/'' เท่านั้น
 */

const THAI_DIGIT_MAP = { '๐': '0', '๑': '1', '๒': '2', '๓': '3', '๔': '4', '๕': '5', '๖': '6', '๗': '7', '๘': '8', '๙': '9' }

const FEE_LINE_RE = /ค่าธรรมเนียม|fee/i
const AMOUNT_LABEL_RE = /จำนวนเงิน|จำนวน|amount/i
const SENDER_LABEL_RE = /(?:^|\s)(?:จาก|ผู้โอน|ผู้ส่ง|โอนจาก|from)(?:\s|:|$)/i
const RECIPIENT_LABEL_RE = /(?:^|\s)(?:ไปยัง|ไปที่|ถึง|ผู้รับ|to)(?:\s|:|$)/i
const BANK_KEYWORD_RE =
  /กสิกร|kbank|kasikorn|ไทยพาณิชย์|scb|กรุงเทพ|bangkok\s*bank|bbl|กรุงศรี|krungsri|กรุงไทย|krungthai|ktb|ทหารไทยธนชาต|ttb|ออมสิน|gsb|promptpay|พร้อมเพย์/i
const BILL_PAYMENT_RE = /จ่ายบิล|บิลสำเร็จ|เติมเงิน|ชำระค่าบริการ|ชำระเงิน/i
const NOTE_LABEL_RE = /บันทึกช่วยจำ|บันทึก|หมายเหตุ|note/i
const OTHER_LABEL_RE = /จำนวนเงิน|จำนวน|amount|ค่าธรรมเนียม|fee|เลขที่|หมายเลข|รหัสอ้างอิง|ref|จาก|ไปยัง|ไปที่|ถึง|วันที่/i
// สถานะ/หัวเรื่องของสลิป (เช่น "โอนเงินสำเร็จ", "รายการสำเร็จ") ไม่ใช่ชื่อคน แม้จะไม่มีตัวเลขหรือ
// keyword ธนาคารอยู่ในบรรทัดก็ตาม ต้องกันไว้ไม่ให้ positional fallback หยิบมาเป็น payer_name ผิด ๆ
// (ทดสอบ E2E จริงพบ "โอนเงินเรียบร้อย" เป็นอีก variant ของข้อความสถานะที่ไม่มีคำว่า "สำเร็จ")
const STATUS_LINE_RE =
  /สำเร็จ|เรียบร้อย|รายการโอนเงิน|ธุรกรรม|transaction|transfer\s*success|payment\s*success|1\s*hour\s*ready/i

// คำ label ทั่วไปในสลิป (ไม่ใช่ชื่อบุคคล) — E2E จริงพบว่าเมื่อ label ผู้โอน (เช่น "จาก") ถูก OCR
// อ่านไม่ออก positional fallback ใน extractPayerName() จะไล่หาบรรทัด "ที่ดูเหมือนชื่อ" บรรทัดถัดไป
// แล้วดันไปเจอ label อื่น (เช่น "จำนวนเงิน") ก่อนถึงชื่อจริง ต้องกันบรรทัด label เหล่านี้ทิ้งไปด้วย
const NON_NAME_LABEL_RE =
  /จำนวนเงิน|จำนวน|ค่าธรรมเนียม|fee|วันที่|เวลา|เลขที่รายการ|เลขที่อ้างอิง|รหัสอ้างอิง|หมายเลขอ้างอิง|บันทึกช่วยจำ|บันทึก|หมายเหตุ|รายละเอียด|ธนาคาร|พร้อมเพย์|จาก|ถึง|ไปยัง|ไปที่|ผู้รับ|ผู้โอน/i

// วลีสถานะสลิป "ตัวเต็ม" ที่ใช้เทียบ fuzzy กับบรรทัดที่ OCR อ่านเพี้ยนจนไม่ตรง STATUS_LINE_RE พอดี
// (เช่น "โอนเจงินสำเร็" จาก "โอนเงินสำเร็จ" — มีตัวอักษรแทรก/หายไปสองสามตัว) ใช้เฉพาะเทียบกับ
// วลีเหล่านี้เท่านั้น ไม่ใช่ fuzzy matching แบบกว้าง ๆ เพื่อไม่ให้ชื่อคนจริงโดน reject ผิด
const STATUS_PHRASES = [
  'โอนเงินสำเร็จ',
  'โอนสำเร็จ',
  'ทำรายการสำเร็จ',
  'รายการสำเร็จ',
  'โอนเงินเรียบร้อย',
  'รายการโอนสำเร็จ',
  'รายการโอนเงินสำเร็จ',
  'รายการโอนเงินพร้อมเพย์สำเร็จ',
]

/** Levenshtein edit distance แบบ plain JS ล้วน ๆ (ไม่เพิ่ม dependency) */
function levenshteinDistance(a, b) {
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m

  let prevRow = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    const currRow = [i]
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      currRow[j] = Math.min(
        prevRow[j] + 1, // ลบ
        currRow[j - 1] + 1, // เพิ่ม
        prevRow[j - 1] + cost, // แทนที่
      )
    }
    prevRow = currRow
  }
  return prevRow[n]
}

// วรรณยุกต์/สระลอยของไทยที่ Tesseract อ่านหลุดหรือผิดบ่อยที่สุด (ั ิ ี ึ ื ุ ู ็ ่ ้ ๊ ๋ ์ ํ ๎)
// — เป็น combining mark ทั้งหมด (ไม่ใช่พยัญชนะ/สระเต็มตัวอย่าง ำ/า/เ/โ/ไ) ตัดออกเฉพาะตอน "เทียบ" กับ
// วลีสถานะเท่านั้น (ไม่กระทบข้อความจริงที่เก็บ) เพื่อให้ noise ระดับวรรณยุกต์ไม่ถ่วง similarity score
// ของพยัญชนะหลัก ("โอน"/"เงิน"/"สำเร็จ") ที่เป็นตัวบ่งชี้จริงว่าเป็นข้อความสถานะหรือไม่
const THAI_COMBINING_MARK_RE = /[ัิ-ฺ็-๎]/g
function skeletonize(t) {
  return t.replace(THAI_COMBINING_MARK_RE, '')
}

// ตัวเลข/สัญลักษณ์ OCR artifact ที่นำหน้าบรรทัด (เช่น "2 ไอนเงนสาเรจ") — ชื่อคนไทยไม่มีทางขึ้นต้น
// ด้วยตัวเลข ตัดออกเฉพาะ "ก่อนตรวจ fuzzy status" เท่านั้น (ไม่กระทบข้อความจริงที่เก็บเป็น payer_name)
function stripLeadingOcrArtifact(t) {
  return t.replace(/^[0-9๐-๙\s.,:;|_-]+/, '')
}

// threshold ค่อนข้างสูง (0.75) + จำกัดผลต่างความยาวไม่เกิน 4 ตัวอักษร (เทียบบนรูป skeleton) — กัน
// false positive กับชื่อคนจริงที่ยาว/สั้นต่างจากวลีสถานะมาก ในขณะที่ยังจับ OCR typo ของวลีสถานะได้
// ไม่ว่าจะเป็นตัวอักษรแทรก/หาย หรือวรรณยุกต์/สระลอยที่อ่านผิด/อ่านหลุดไปทั้งหมด
const FUZZY_STATUS_MAX_LEN_DIFF = 4
const FUZZY_STATUS_SIMILARITY_THRESHOLD = 0.75

function matchesStatusPhraseSkeleton(t) {
  if (!t) return false
  const candidateSkeleton = skeletonize(t)
  for (const phrase of STATUS_PHRASES) {
    const phraseSkeleton = skeletonize(phrase)
    if (Math.abs(candidateSkeleton.length - phraseSkeleton.length) > FUZZY_STATUS_MAX_LEN_DIFF) continue
    const distance = levenshteinDistance(candidateSkeleton, phraseSkeleton)
    const maxLen = Math.max(candidateSkeleton.length, phraseSkeleton.length)
    const similarity = 1 - distance / maxLen
    if (similarity >= FUZZY_STATUS_SIMILARITY_THRESHOLD) return true
  }
  return false
}

/**
 * ตรวจว่าบรรทัดหนึ่ง "ดูเหมือนข้อความสถานะที่ OCR อ่านเพี้ยนหนัก" หรือไม่ (fuzzy, แบบ conservative)
 * ลองเทียบ 2 รูป: (1) ข้อความเดิม (2) ข้อความที่ตัด prefix ตัวเลข/สัญลักษณ์ OCR artifact ออกก่อน
 * — ข้อ (2) มีไว้จับกรณีอย่าง "2 ไอนเงนสาเรจ" ที่ตัวเลขนำหน้าเป็น OCR artifact ไม่ใช่ส่วนของชื่อ
 * ทั้งสองรูปยังต้องผ่าน threshold เดิม (0.75) เสมอ ไม่มีการลด threshold ให้กรณีมี prefix ตัวเลข
 */
function isFuzzyStatusLine(t) {
  if (!t) return false
  if (matchesStatusPhraseSkeleton(t)) return true

  const stripped = stripLeadingOcrArtifact(t)
  if (stripped !== t && stripped.length >= 4 && matchesStatusPhraseSkeleton(stripped)) return true

  return false
}

const THAI_MONTH_MAP = {
  มค: 1, กพ: 2, มีค: 3, เมย: 4, พค: 5, มิย: 6,
  กค: 7, สค: 8, กย: 9, ตค: 10, พย: 11, ธค: 12,
}
// OCR (Tesseract) บางครั้งอ่านเดือนย่อ "พ.ค." ผิดเป็นตัวอักษรละติน (เช่น "W.n.", "W.A.") เพราะฟอนต์
// บางแบบทำให้ พ/ค ดูคล้ายตัวอักษรละติน — กู้คืนได้เฉพาะตอนอยู่ในรูป "candidate" ของ THAI_MONTH_RE
// เอง (ล้อมด้วยตัวเลขวัน + ปีเสมอ ตามโครงสร้าง regex ด้านล่าง) ห้ามแทนที่ลอย ๆ นอกบริบทวันที่
const OCR_MISREAD_MONTH_MAP = { wn: 5, wa: 5 }
// หมายเหตุ: escape จุด (\.?) ทุกจุด ห้ามใช้ . แบบ wildcard เด็ดขาด ไม่งั้น "ม.ค." (wildcard)
// จะ match ทับ "มี.ค." โดยไม่ตั้งใจ เพราะ . แบบไม่ escape หมายถึง "ตัวอักษรอะไรก็ได้"
// [Ww]\.?[NnAa]\.? ครอบเฉพาะ misread candidate ของ "พ.ค." ("W.n."/"W.A.") — ยังคงต้องอยู่ในตำแหน่ง
// เดียวกับเดือนไทยทุกตัว คือถูกล้อมด้วย \d{1,2} ... \d{2,4} เสมอ จึงยังคงเป็น "date context" เดิม
const THAI_MONTH_RE =
  /(\d{1,2})\s*(ม\.?ค\.?|ก\.?พ\.?|มี\.?ค\.?|เม\.?ย\.?|พ\.?ค\.?|มิ\.?ย\.?|ก\.?ค\.?|ส\.?ค\.?|ก\.?ย\.?|ต\.?ค\.?|พ\.?ย\.?|ธ\.?ค\.?|[Ww]\.?[NnAa]\.?)\s*(\d{2,4})/

const REF_LABEL_PATTERNS = [
  /เลขที่รายการ/i,
  /เลขที่อ้างอิง\s*1/i,
  /เลขที่อ้างอิง\s*2/i,
  /หมายเลขอ้างอิง/i,
  /เลขที่อ้างอิง/i,
  /รหัสอ้างอิง/i,
  /Ref(?:erence)?\s*(?:No|ID)?\.?/i,
  /Transaction\s*ID/i,
]

/**
 * OCR (Tesseract) บางครั้งอ่านสระอำ (ำ, U+0E33) เป็นรูปแยกส่วนแบบ legacy คือ
 * นิคหิต + สระอา (ํ + า, U+0E4D U+0E32) แทนที่จะเป็นอักขระเดียว — Unicode NFC ไม่ได้รวมกรณีนี้
 * ให้อัตโนมัติ (ภาษาไทยไม่มี canonical decomposition ของ ำ) จึงต้องแทนที่ตรง ๆ ด้วยมือ
 * เป็นการแทนที่ระดับอักขระล้วน ๆ (ไม่เดาความหมาย) เพื่อให้ regex ที่ใช้ตัว ำ ปกติ (เช่น STATUS_LINE_RE)
 * จับคู่ได้ไม่ว่า OCR จะแยกส่วนสระหรือไม่
 */
function normalizeThaiSaraAm(text) {
  return text.replace(/ํา/g, 'ำ')
}

/** normalize whitespace + เลขไทยเป็นเลขอารบิก (ปลอดภัย ไม่กระทบ reference number) */
export function normalizeOcrText(text) {
  let t = String(text || '').replace(/[๐-๙]/g, (d) => THAI_DIGIT_MAP[d])
  t = normalizeThaiSaraAm(t)
  t = t.replace(/[\t ]+/g, ' ')
  return t
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .join('\n')
}

/**
 * หาค่าที่อยู่ "หลัง label" — ลองบรรทัดเดียวกันก่อน (หลังเครื่องหมาย : หรือช่องว่าง)
 * ถ้าไม่มีค่อยลองบรรทัดถัดไป คืนค่าจาก parseValue(s) ตัวแรกที่ไม่เป็น null
 */
function findLabeledValue(lines, labelRegex, parseValue, excludeRegex) {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (excludeRegex && excludeRegex.test(line)) continue
    const match = line.match(labelRegex)
    if (!match) continue

    const rest = line.slice(match.index + match[0].length).replace(/^[:\s-]+/, '').trim()
    if (rest) {
      const parsed = parseValue(rest)
      if (parsed !== null && parsed !== undefined) return parsed
    }

    const next = lines[i + 1]
    if (next && !(excludeRegex && excludeRegex.test(next))) {
      const parsed = parseValue(next)
      if (parsed !== null && parsed !== undefined) return parsed
    }
  }
  return null
}

function parseAmountFromLine(s) {
  const m = s.match(/\b\d{1,3}(?:,\d{3})*\.\d{2}\b|\b\d+\.\d{2}\b/)
  if (!m) return null
  const n = parseFloat(m[0].replace(/,/g, ''))
  return Number.isFinite(n) ? n : null
}

function extractAmount(lines) {
  const labeled = findLabeledValue(lines, AMOUNT_LABEL_RE, parseAmountFromLine, FEE_LINE_RE)
  if (labeled !== null) return labeled

  // fallback: หาเลขทศนิยม 2 ตำแหน่งที่เด่นชัดในเอกสาร (ข้ามบรรทัดค่าธรรมเนียม) เผื่อสลิปไม่มี label ชัดเจน
  for (const line of lines) {
    if (FEE_LINE_RE.test(line)) continue
    const amount = parseAmountFromLine(line)
    if (amount !== null) return amount
  }
  return null
}

function parseReferenceValue(s) {
  const m = s.trim().match(/[A-Za-z0-9]{5,}/)
  return m ? m[0] : null // ไม่แก้ตัวพิมพ์เล็ก/ใหญ่หรือตัดอักขระ รักษาให้ตรงกับ OCR ต้นฉบับ
}

function extractReferenceNumber(lines) {
  for (const pattern of REF_LABEL_PATTERNS) {
    const value = findLabeledValue(lines, pattern, parseReferenceValue)
    if (value) return value
  }
  return null
}

/**
 * ตรวจว่าข้อความบรรทัดหนึ่ง "ดูเหมือนชื่อคน" หรือไม่ — ใช้เป็นตัวกรองก่อนหยิบไปเป็น payer_name
 * export ไว้เพื่อให้ unit test เรียกตรง ๆ ได้ (ดู scripts/test-slip-parser.mjs)
 */
export function looksLikeName(s) {
  // normalize สระอำที่นี่ด้วย เผื่อถูกเรียกตรง ๆ ด้วยข้อความดิบที่ยังไม่ผ่าน normalizeOcrText
  const t = normalizeThaiSaraAm((s || '').trim())
  if (!t || t.length > 60) return false
  if (/\d{4,}/.test(t)) return false // เลขบัญชี/เลขอ้างอิงยาว ไม่ใช่ชื่อ
  if (SENDER_LABEL_RE.test(t) || RECIPIENT_LABEL_RE.test(t)) return false
  if (BANK_KEYWORD_RE.test(t)) return false
  if (NON_NAME_LABEL_RE.test(t)) return false // label ทั่วไปของสลิป (จำนวนเงิน/ค่าธรรมเนียม/ฯลฯ) ไม่ใช่ชื่อคน
  if (STATUS_LINE_RE.test(t)) return false // "โอนเงินสำเร็จ", "รายการสำเร็จ" ฯลฯ ไม่ใช่ชื่อคน
  if (isFuzzyStatusLine(t)) return false // OCR typo ของวลีสถานะ (เช่น "โอนเจงินสำเร็") ก็ไม่ใช่ชื่อคน
  if (THAI_MONTH_RE.test(t)) return false // บรรทัดวันที่/เวลา ไม่ใช่ชื่อคน
  if (/^\d{1,2}:\d{2}/.test(t)) return false // บรรทัดเวลาล้วน ๆ
  if (/^[x*]{2,}/i.test(t)) return false // เลขบัญชีที่ถูกปิดบัง เช่น xxx-xxx-9913
  return /[ก-๙a-zA-Z]/.test(t)
}

function cleanName(s) {
  return s.trim().replace(/\s{2,}/g, ' ')
}

/**
 * payer_name ต้องเป็น "คนที่โอนเงินเข้ามา" (ผู้ส่ง) เท่านั้น ห้ามเป็นผู้รับ
 * 1) หา label ผู้โอนที่ชัดเจนก่อน (จาก/ผู้โอน/ผู้ส่ง/โอนจาก) — แม่นยำสุด ใช้ก่อนเสมอ
 * 2) สลิป "จ่ายบิล" ไม่มีแนวคิด "ผู้โอน" ที่ชัดเจน ห้ามเดาจากชื่อเจ้าของบัญชีที่จ่ายบิล
 * 3) ถ้าไม่มี label เลย (บางสลิป KBank) ใช้ชื่อแรกที่ "ดูเหมือนชื่อคน" ก่อนถึงชื่อผู้รับ (ถ้ามี label ผู้รับ)
 */
function extractPayerName(lines, isBillPayment) {
  const labeled = findLabeledValue(lines, SENDER_LABEL_RE, (s) => (looksLikeName(s) ? cleanName(s) : null))
  if (labeled) return labeled

  if (isBillPayment) return ''

  const recipientIdx = lines.findIndex((l) => RECIPIENT_LABEL_RE.test(l))
  for (let i = 0; i < lines.length; i++) {
    if (recipientIdx !== -1 && i >= recipientIdx) break
    if (looksLikeName(lines[i])) return cleanName(lines[i])
  }
  return ''
}

function extractDateTime(lines) {
  for (const line of lines) {
    const m = line.match(THAI_MONTH_RE)
    if (!m) continue

    const day = m[1].padStart(2, '0')
    const monthKey = m[2].replace(/\./g, '')
    // เดือนไทยปกติก่อน แล้วค่อย fallback ไป OCR misread candidate (พ.ค. ที่ถูกอ่านผิดเป็นละติน)
    // — ทั้งสองกรณีมาจาก match เดียวกันของ THAI_MONTH_RE จึงล้อมด้วยวัน+ปีเสมอ ไม่มีทางหลุดมาแบบลอย ๆ
    const month = THAI_MONTH_MAP[monthKey] || OCR_MISREAD_MONTH_MAP[monthKey.toLowerCase()]
    if (!month) continue

    let yearNum = parseInt(m[3], 10)
    if (m[3].length <= 2) yearNum += 2500
    if (yearNum > 2400) yearNum -= 543 // พ.ศ. -> ค.ศ.
    const date = `${yearNum}-${String(month).padStart(2, '0')}-${day}`

    const timeMatch = line.match(/(\d{1,2}):(\d{2})(?::\d{2})?/) || lines.join('\n').match(/(\d{1,2}):(\d{2})(?::\d{2})?/)
    const time = timeMatch ? `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}` : null

    return { date, time }
  }
  return { date: null, time: null }
}

function extractBank(text) {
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
    if (pattern.test(text)) return label
  }
  return null
}

function extractNote(lines) {
  const value = findLabeledValue(lines, NOTE_LABEL_RE, (s) => {
    const t = s.trim()
    if (!t || t.length > 60) return null
    if (OTHER_LABEL_RE.test(t)) return null
    return t
  })
  return value || ''
}

/**
 * แกะข้อมูลจากข้อความสลิปด้วย regex/heuristic — ถ้าหาไม่พบให้เป็น null (หรือ '' สำหรับ description) เสมอ
 * ห้ามเดาค่า
 */
export function parseSlipText(rawText) {
  const text = normalizeOcrText(rawText)
  const lines = text.split('\n')
  const isBillPayment = BILL_PAYMENT_RE.test(text)

  const { date, time } = extractDateTime(lines)

  // amount/date เป็นฟิลด์บังคับของ backend (ตรวจผ่าน hasRequiredSlipFields) ถ้าอ่านไม่ได้ต้องเป็น
  // null เพื่อให้ flow หยุดและแจ้งผู้ใช้ว่าสแกนไม่สำเร็จ — ส่วน payer_name/reference_number/time
  // เป็นฟิลด์ทางเลือก ถ้าอ่านไม่ได้ให้เป็น '' (ไม่ใช่ null) ตามที่ backend รับค่าเริ่มต้นอยู่แล้ว
  return {
    amount: extractAmount(lines),
    date,
    time: time || '',
    bank: extractBank(text),
    payer_name: extractPayerName(lines, isBillPayment) || '',
    reference_number: extractReferenceNumber(lines) || '',
    description: extractNote(lines),
  }
}

/**
 * ตรวจว่าข้อมูลที่ OCR อ่านได้ครบพอจะบันทึกรายการอัตโนมัติหรือไม่
 * Backend (createTransferTransaction_) บังคับแค่ amount > 0 และ date รูปแบบ YYYY-MM-DD
 * เท่านั้น ฟิลด์อื่น (เวลา/ธนาคาร/ชื่อผู้โอน/เลขอ้างอิง/รายละเอียด) เป็นทางเลือก ปล่อยว่างได้
 */
export function hasRequiredSlipFields(data) {
  const amountOk = typeof data.amount === 'number' && Number.isFinite(data.amount) && data.amount > 0
  const dateOk = typeof data.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.date)
  return amountOk && dateOk
}
