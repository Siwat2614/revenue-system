/**
 * Unit test แบบ plain Node (ไม่เพิ่ม dependency ใหม่) สำหรับ src/services/slipParser.js
 * รันด้วย: node scripts/test-slip-parser.mjs
 *
 * ข้อความตัวอย่างด้านล่างสร้างขึ้นจากโครงสร้างสลิปจริง 6 ธนาคารที่ผู้ใช้ให้มา
 * (เรียงบรรทัดตามลำดับที่ OCR น่าจะอ่านได้จากบนลงล่าง) เพื่อทดสอบ parser แบบ end-to-end
 */
import assert from 'node:assert/strict'
import { parseSlipText, hasRequiredSlipFields, looksLikeName } from '../src/services/slipParser.js'

let passed = 0
let failed = 0

function test(name, fn) {
  try {
    fn()
    passed++
    console.log(`✓ ${name}`)
  } catch (err) {
    failed++
    console.log(`✗ ${name}`)
    console.log(`  ${err.message}`)
  }
}

// 1) KBank — ไม่มี label "จาก/ไปยัง" เลย (ต้องใช้ตำแหน่ง: ชื่อแรกก่อนชื่อผู้รับ)
test('KBank (no จาก/ไปยัง label) — PromptPay', () => {
  const text = [
    'โอนเงินสำเร็จ',
    '15 ส.ค. 69 20:15 น.',
    'นาย ศิวัช น',
    'ธ.กสิกรไทย',
    'XXX-X-XX7451-X',
    'นาย ศิวัช นาคงาม',
    'พร้อมเพย์',
    'xxx-xxx-9913',
    'เลขที่รายการ: 016227201520BPP14880',
    'จำนวน: 79.00 บาท',
  ].join('\n')

  const r = parseSlipText(text)
  assert.equal(r.amount, 79)
  assert.equal(r.date, '2026-08-15')
  assert.equal(r.time, '20:15')
  assert.equal(r.bank, 'KBank')
  assert.equal(r.payer_name, 'นาย ศิวัช น')
  assert.equal(r.reference_number, '016227201520BPP14880')
  assert.equal(hasRequiredSlipFields(r), true)
})

// 2) KBank — มี label "จาก"/"ไปยัง" ชัดเจน ต้องไม่เลือกชื่อหลัง "ไปยัง"
test('KBank (มี จาก/ไปยัง label)', () => {
  const text = [
    '17 ส.ค. 69 17:56 น.',
    'จาก',
    'นาย ศิวัช น',
    'ไปยัง',
    'น.ส. มนัสนันท์ แสงจันทร์',
    'จำนวน 40.00',
    'เลขที่รายการ 016229175629ATF04773',
  ].join('\n')

  const r = parseSlipText(text)
  assert.equal(r.amount, 40)
  assert.equal(r.date, '2026-08-17')
  assert.equal(r.time, '17:56')
  assert.equal(r.payer_name, 'นาย ศิวัช น')
  assert.notEqual(r.payer_name, 'น.ส. มนัสนันท์ แสงจันทร์')
  assert.equal(r.reference_number, '016229175629ATF04773')
})

// 3) SCB — reference มาจาก "รหัสอ้างอิง", amount มี comma, มี "บันทึกช่วยจำ"
test('SCB', () => {
  const text = [
    'SCB',
    '01 ส.ค. 2569 - 16:38',
    'รหัสอ้างอิง: 202608012fCT6v6zQW4qpePHA',
    'จาก',
    'นางสาว ศิริรัตน์ น.',
    'xxx-xxx465-3',
    'ไปยัง',
    'นาย ศิวัช นาคงาม',
    'xxx-xxx-9913',
    'จำนวนเงิน',
    '4,500.00',
    'บันทึกช่วยจำ',
    'รายเดือน',
  ].join('\n')

  const r = parseSlipText(text)
  assert.equal(r.amount, 4500)
  assert.equal(r.date, '2026-08-01')
  assert.equal(r.time, '16:38')
  assert.equal(r.bank, 'SCB')
  assert.equal(r.payer_name, 'นางสาว ศิริรัตน์ น.')
  assert.equal(r.reference_number, '202608012fCT6v6zQW4qpePHA')
  assert.equal(r.description, 'รายเดือน')
})

// 4) Krungthai — สลิป "จ่ายบิล" ต้องไม่เดา payer_name และต้องใช้ "เลขที่อ้างอิง 1" แทน "รหัสอ้างอิง"
test('Krungthai (จ่ายบิล — ไม่มีผู้โอนชัดเจน)', () => {
  const text = [
    'จ่ายบิลสำเร็จ',
    'รหัสอ้างอิง',
    'C202608156227231156712',
    'นาย ศิวัช น ***',
    'กรุงไทย',
    'XXX-X-XX929-1',
    '1 HOUR READY',
    '(110240013767302)',
    'เลขที่อ้างอิง 1',
    'NGD260815235759DF57',
    'เลขที่อ้างอิง 2',
    'GWCA006394',
    'จำนวนเงิน',
    '70.00 บาท',
    'ค่าธรรมเนียม',
    '0.00 บาท',
    'วันที่ทำรายการ',
    '15 ส.ค. 2569 - 23:59',
  ].join('\n')

  const r = parseSlipText(text)
  assert.equal(r.amount, 70)
  assert.equal(r.date, '2026-08-15')
  assert.equal(r.time, '23:59')
  assert.equal(r.bank, 'Krungthai')
  assert.equal(r.payer_name, '') // ห้ามเดาจากชื่อเจ้าของบัญชีที่จ่ายบิล
  assert.equal(r.reference_number, 'NGD260815235759DF57') // ต้องไม่ใช่ C202608156227231156712
})

// 5) Krungsri — รูปแบบ "ชื่อผู้โอน ↓ ชื่อผู้รับ" ไม่มี label, amount มี comma, ปี พ.ศ. 4 หลัก
test('Krungsri (ไม่มี label, ตำแหน่งชื่อแรก = ผู้โอน)', () => {
  const text = [
    'โอนเงินสำเร็จ',
    '31 พ.ค. 2567 19:01:01',
    'PATTAMAPORN C',
    'XXX-1-81432-X',
    'นาย ศิวัช นาคงาม',
    'XXX-XXX-9913',
    'จำนวนเงิน',
    '1,000.00 THB',
    'หมายเลขอ้างอิง',
    'BAYM3161486955',
    'บันทึกช่วยจำ',
    'สมทบทุนการศึกษา',
  ].join('\n')

  const r = parseSlipText(text)
  assert.equal(r.amount, 1000)
  assert.equal(r.date, '2024-05-31')
  assert.equal(r.time, '19:01')
  assert.equal(r.payer_name, 'PATTAMAPORN C')
  assert.notEqual(r.payer_name, 'นาย ศิวัช นาคงาม')
  assert.equal(r.reference_number, 'BAYM3161486955')
  assert.equal(r.description, 'สมทบทุนการศึกษา')
})

// 6) Bangkok Bank — "จาก"/"ไปที่", หมายเลขอ้างอิง (สั้น) ต้องถูกเลือกก่อนเลขที่อ้างอิง (ยาว)
test('Bangkok Bank', () => {
  const text = [
    'Bangkok Bank',
    'รายการสำเร็จ',
    '12 ก.ย. 68, 16:45',
    'จำนวนเงิน',
    '1,000.00 THB',
    'จาก',
    'น.ส. ธนศิริ',
    '431-0-xxx565',
    'ธนาคารกรุงเทพ',
    'ไปที่',
    'นาย ศิวัช นาคงาม',
    '080-xxx-9913',
    'พร้อมเพย์',
    'ค่าธรรมเนียม 0.00 THB',
    'บันทึก',
    'pocketmoneyntah add-1',
    'หมายเลขอ้างอิง',
    '549728',
    'เลขที่อ้างอิง',
    '2025091216450123005322608',
  ].join('\n')

  const r = parseSlipText(text)
  assert.equal(r.amount, 1000)
  assert.equal(r.date, '2025-09-12')
  assert.equal(r.time, '16:45')
  assert.equal(r.bank, 'BBL')
  assert.equal(r.payer_name, 'น.ส. ธนศิริ')
  assert.notEqual(r.payer_name, 'นาย ศิวัช นาคงาม')
  assert.equal(r.reference_number, '549728') // ต้องเลือกอันสั้นกว่า ไม่ใช่เลขที่อ้างอิงยาว
  assert.equal(r.description, 'pocketmoneyntah add-1')
})

// 7) GSB/ออมสิน — reference มาจาก "รหัสอ้างอิง" (fallback เพราะไม่มี label อื่นที่สูงกว่า), ต้องข้ามบรรทัดค่าธรรมเนียม
test('GSB (ออมสิน)', () => {
  const text = [
    'รายการโอนเงินพร้อมเพย์สำเร็จ',
    'จำนวนเงิน',
    '1,100.00',
    '0.00 ค่าธรรมเนียม',
    'รหัสอ้างอิง: 4149158318831000009B9790',
    '28 พ.ค. 2567 15:33',
    'จาก',
    'นางสาว มัลลิกา พนมเขต',
    'ธนาคารออมสิน',
    '0204xxxx3741',
    'ถึง',
    'นาย ณธิพงศ์ อธิพิทักษ์เมธี',
    'พร้อมเพย์',
    'xxx-xxx-0377',
  ].join('\n')

  const r = parseSlipText(text)
  assert.equal(r.amount, 1100)
  assert.equal(r.date, '2024-05-28')
  assert.equal(r.time, '15:33')
  assert.equal(r.bank, 'GSB')
  assert.equal(r.payer_name, 'นางสาว มัลลิกา พนมเขต')
  assert.notEqual(r.payer_name, 'นาย ณธิพงศ์ อธิพิทักษ์เมธี')
  assert.equal(r.reference_number, '4149158318831000009B9790')
})

// 8b) E2E พบจริง: OCR อ่าน "โอนเงินสำเร็จ" (Unicode ปกติ) เป็นบรรทัดแรกไม่มี label จาก/ไปยัง
// ต้องไม่ถูกหยิบเป็น payer_name (STATUS_LINE_RE ต้องกรองบรรทัดสถานะทิ้งก่อนถึงบรรทัดชื่อจริง)
test('บรรทัดสถานะ "โอนเงินสำเร็จ" (Unicode ปกติ) ต้องไม่ถูกเดาเป็น payer_name', () => {
  const text = ['โอนเงินสำเร็จ', 'นาย ศิวัช น'].join('\n')
  const r = parseSlipText(text)
  assert.notEqual(r.payer_name, 'โอนเงินสำเร็จ')
  assert.equal(r.payer_name, 'นาย ศิวัช น')
})

// 8c) E2E พบจริง: OCR บางครั้งอ่านสระอำเป็นรูปแยกส่วน (นิคหิต ํ + สระอา า แทนตัวเดียว ำ)
// ทำให้ "สำเร็จ" ที่ถูกต้องกลายเป็น "สําเร็จ" (คนละ byte) — STATUS_LINE_RE เดิมจับด้วยตัว ำ
// ปกติเท่านั้น จึงพลาด ต้อง normalize ก่อนจึงจะกรองบรรทัดสถานะได้ถูกต้องไม่ว่า OCR จะแยกสระหรือไม่
test('บรรทัดสถานะ "โอนเงินสําเร็จ" (สระอำแยกส่วนแบบ OCR) ต้องไม่ถูกเดาเป็น payer_name', () => {
  const decomposed = 'โอนเงินสําเร็จ' // ส + ํ(นิคหิต) + า(สระอา) + เร็จ = "สําเร็จ" แบบแยกส่วน
  const text = [decomposed, 'นาย ศิวัช น'].join('\n')
  const r = parseSlipText(text)
  assert.notEqual(r.payer_name, decomposed)
  assert.equal(r.payer_name, 'นาย ศิวัช น')
})

// 8d) E2E พบจริง: Tesseract อ่าน "พ.ค." ผิดเป็น "W.n." — กู้คืนได้เฉพาะเมื่ออยู่ในบริบทวันที่
// (ล้อมด้วยตัวเลขวัน + ปี) เท่านั้น
test('OCR misread เดือน "W.n." ในบริบทวันที่ครบ (วัน+เดือน+ปี) -> กู้คืนเป็น พ.ค.', () => {
  const r = parseSlipText('31 W.n. 2567 19:01')
  assert.equal(r.date, '2024-05-31')
  assert.equal(r.time, '19:01')
})

// 8e) เช่นเดียวกับข้างบนแต่เป็น variant "W.A."
test('OCR misread เดือน "W.A." ในบริบทวันที่ครบ -> กู้คืนเป็น พ.ค.', () => {
  const r = parseSlipText('28 W.A. 2567 15:33')
  assert.equal(r.date, '2024-05-28')
  assert.equal(r.time, '15:33')
})

// 8f) "W.n." ที่อยู่เดี่ยว ๆ ไม่มีวัน/ปีล้อมรอบ — ห้ามเดา date เด็ดขาด
test('OCR misread "W.n." อยู่เดี่ยว ๆ ไม่มีบริบทวันที่ -> ห้ามเดา date', () => {
  const r = parseSlipText('W.n.')
  assert.equal(r.date, null)
  assert.equal(hasRequiredSlipFields(r), false)
})

// 8g) เช่นเดียวกับข้างบนแต่เป็น "W.A." อยู่เดี่ยว ๆ
test('OCR misread "W.A." อยู่เดี่ยว ๆ ไม่มีบริบทวันที่ -> ห้ามเดา date', () => {
  const r = parseSlipText('W.A.')
  assert.equal(r.date, null)
  assert.equal(hasRequiredSlipFields(r), false)
})

// 8h) E2E พบจริง (สลิป GSB): OCR อ่าน label "จาก" ไม่ออกเลย ทำให้ positional fallback
// ไล่ไปเจอ "จำนวนเงิน" (label ของยอดเงิน) ก่อนถึงชื่อจริง ต้องกันบรรทัด label ทิ้งด้วย
test('looksLikeName("จำนวนเงิน") -> false', () => {
  assert.equal(looksLikeName('จำนวนเงิน'), false)
})

test('looksLikeName("ค่าธรรมเนียม") -> false', () => {
  assert.equal(looksLikeName('ค่าธรรมเนียม'), false)
})

test('looksLikeName("เลขที่รายการ") -> false', () => {
  assert.equal(looksLikeName('เลขที่รายการ'), false)
})

test('looksLikeName("โอนเงินสำเร็จ") -> false', () => {
  assert.equal(looksLikeName('โอนเงินสำเร็จ'), false)
})

test('looksLikeName("โอนเงินสําเร็จ") (สระอำแยกส่วน) -> false', () => {
  assert.equal(looksLikeName('โอนเงินสําเร็จ'), false)
})

// E2E พบจริง (สลิป Krungsri): OCR อ่าน "โอนเงินสำเร็จ" เพี้ยนเป็น "โอนเจงินสำเร็"
// (แทรก "จ" กลางคำ + ตัด "จ" ท้ายคำ) — STATUS_LINE_RE แบบ exact match จับไม่ได้ ต้องใช้ fuzzy
test('looksLikeName("โอนเจงินสำเร็") (OCR typo ของวลีสถานะ) -> false', () => {
  assert.equal(looksLikeName('โอนเจงินสำเร็'), false)
})

test('looksLikeName("นาย ศิวัช นาคงาม") (ชื่อคนจริง) -> true', () => {
  assert.equal(looksLikeName('นาย ศิวัช นาคงาม'), true)
})

// 8i) fixture จำลองสถานการณ์จริงจาก E2E (สลิป GSB): OCR อ่าน label "จาก" ไม่ออก (บรรทัดนั้นหายไปเลย)
// ก่อนแก้ไข positional fallback จะหยิบ "จำนวนเงิน" เป็น payer_name ผิด ๆ
test('GSB fixture (ไม่มี label "จาก" — OCR อ่านไม่ออก) — payer_name ต้องไม่ใช่ "จำนวนเงิน"', () => {
  const text = [
    'รายการโอนเงินพร้อมเพย์สำเร็จ',
    'จำนวนเงิน',
    '1,100.00',
    '28 พ.ค. 2567 15:33',
    'นางสาว มัลลิกา พนมเขต',
    'ธนาคารออมสิน',
    '0204xxxx3741',
    'ถึง',
    'นาย ณธิพงศ์ อธิพิทักษ์เมธี',
    'พร้อมเพย์',
    'xxx-xxx-0377',
  ].join('\n')

  const r = parseSlipText(text)
  assert.notEqual(r.payer_name, 'จำนวนเงิน')
  assert.equal(r.payer_name, 'นางสาว มัลลิกา พนมเขต')
})

// 8j) fixture จำลองสถานการณ์จริงจาก E2E (สลิป Krungsri): บรรทัดสถานะถูก OCR อ่านเพี้ยนเป็น
// "โอนเจงินสำเร็" ก่อนแก้ไข positional fallback จะหยิบบรรทัดนี้เป็น payer_name ผิด ๆ
test('Krungsri fixture (บรรทัดสถานะเพี้ยนเป็น "โอนเจงินสำเร็") — payer_name ต้องไม่ใช่ข้อความเพี้ยนนั้น', () => {
  const text = [
    'โอนเจงินสำเร็', // OCR typo ของ "โอนเงินสำเร็จ"
    '31 พ.ค. 2567 19:01:01',
    'PATTAMAPORN C',
    'XXX-1-81432-X',
    'นาย ศิวัช นาคงาม',
    'XXX-XXX-9913',
    'จำนวนเงิน',
    '1,000.00 THB',
    'หมายเลขอ้างอิง',
    'BAYM3161486955',
  ].join('\n')

  const r = parseSlipText(text)
  assert.notEqual(r.payer_name, 'โอนเจงินสำเร็')
  assert.equal(r.payer_name, 'PATTAMAPORN C')
})

// 8k) E2E รอบ 2 พบจริง (สลิป Krungsri): OCR อ่านบรรทัดสถานะซ้ำเป็นบรรทัดที่ 2 เพี้ยนหนักกว่าเดิม
// เป็น "2 ไอนเงนสาเรจ" (ไม่มีวรรณยุกต์/สระลอยเหลือเลย + มีเลข "2" นำหน้า) fuzzy เดิม (เทียบตัวอักษร
// ดิบ) similarity ไม่ถึง threshold ต้องใช้ skeleton (ตัดวรรณยุกต์ก่อนเทียบ) + ตัด prefix ตัวเลขก่อน
test('looksLikeName("2 ไอนเงนสาเรจ") (OCR เพี้ยนหนัก + เลขนำหน้า) -> false', () => {
  assert.equal(looksLikeName('2 ไอนเงนสาเรจ'), false)
})

test('looksLikeName("2 โอนเงินสำเร็จ") (มีเลขนำหน้าแต่ข้อความสถานะชัดเจน) -> false', () => {
  assert.equal(looksLikeName('2 โอนเงินสำเร็จ'), false)
})

test('looksLikeName("3 รายการสำเร็จ") (มีเลขนำหน้าแต่ข้อความสถานะชัดเจน) -> false', () => {
  assert.equal(looksLikeName('3 รายการสำเร็จ'), false)
})

test('looksLikeName("นาย ศิวัช นาคงาม") (ชื่อคนจริง) -> true (ไม่ถูก reject ผิดจาก skeleton fuzzy)', () => {
  assert.equal(looksLikeName('นาย ศิวัช นาคงาม'), true)
})

test('looksLikeName("นางสาว มัลลิกา พนม") (ชื่อคนจริง) -> true (ไม่ถูก reject ผิดจาก skeleton fuzzy)', () => {
  assert.equal(looksLikeName('นางสาว มัลลิกา พนม'), true)
})

// 8l) fixture จำลองสถานการณ์จริงจาก E2E รอบ 2 (สลิป Krungsri): OCR อ่านบรรทัดสถานะซ้ำ 2 บรรทัด
// บรรทัดแรกเพี้ยนแบบมีตัวอักษรแทรก/หาย บรรทัดที่ 2 เพี้ยนหนักกว่า (ไม่มีวรรณยุกต์ + มีเลขนำหน้า)
// ทั้งสองบรรทัดต้องถูกกรองทิ้ง ไม่ใช่แค่บรรทัดแรก
test('Krungsri fixture (บรรทัดสถานะซ้ำ 2 บรรทัด เพี้ยนคนละแบบ) — payer_name ต้องไม่ใช่บรรทัดสถานะใดเลย', () => {
  const text = [
    'โอนเจงินสำเร็', // OCR typo ของ "โอนเงินสำเร็จ" (บรรทัดที่ 1)
    '2 ไอนเงนสาเรจ', // OCR typo เดียวกัน เพี้ยนหนักกว่า + มีเลขนำหน้า (บรรทัดที่ 2 ซ้ำ)
    '31 พ.ค. 2567 19:01:01',
    'PATTAMAPORN C',
    'XXX-1-81432-X',
    'นาย ศิวัช นาคงาม',
    'XXX-XXX-9913',
    'จำนวนเงิน',
    '1,000.00 THB',
    'หมายเลขอ้างอิง',
    'BAYM3161486955',
  ].join('\n')

  const r = parseSlipText(text)
  assert.notEqual(r.payer_name, 'โอนเจงินสำเร็')
  assert.notEqual(r.payer_name, '2 ไอนเงนสาเรจ')
  assert.equal(r.payer_name, 'PATTAMAPORN C')
})

// 8m) ถ้าไม่มีบรรทัดไหนดูน่าเชื่อถือว่าเป็นชื่อคนเลย (ทั้งหมดเป็น label/สถานะ/วันที่) ต้องได้ payer_name
// ว่างเปล่า ห้ามเดาสุ่มหยิบบรรทัดใดบรรทัดหนึ่งมาใช้
test('ไม่มีชื่อคนที่น่าเชื่อถือเหลือเลย -> payer_name ต้องเป็นค่าว่าง', () => {
  const text = [
    '2 ไอนเงนสาเรจ',
    'จำนวนเงิน',
    '1,000.00',
    '31 พ.ค. 2567',
    'ค่าธรรมเนียม',
    '0.00',
  ].join('\n')

  const r = parseSlipText(text)
  assert.equal(r.payer_name, '')
})

// 8) Edge case — อ่านไม่ได้เลย ต้องไม่เดาอะไรทั้งสิ้น
test('ข้อความอ่านไม่รู้เรื่อง — ต้องไม่เดาอะไรเลย', () => {
  const r = parseSlipText('xxxx yyyy zzzz ###')
  assert.equal(r.amount, null)
  assert.equal(r.date, null)
  assert.equal(r.time, '')
  assert.equal(r.payer_name, '')
  assert.equal(r.reference_number, '')
  assert.equal(hasRequiredSlipFields(r), false)
})

// 9) hasRequiredSlipFields — ต้อง false ถ้าขาด amount หรือ date อย่างใดอย่างหนึ่ง
test('hasRequiredSlipFields — ต้องผ่านเฉพาะเมื่อมีทั้ง amount และ date', () => {
  assert.equal(hasRequiredSlipFields({ amount: 100, date: '2026-08-15' }), true)
  assert.equal(hasRequiredSlipFields({ amount: null, date: '2026-08-15' }), false)
  assert.equal(hasRequiredSlipFields({ amount: 100, date: null }), false)
  assert.equal(hasRequiredSlipFields({ amount: 0, date: '2026-08-15' }), false) // amount ต้อง > 0
  assert.equal(hasRequiredSlipFields({ amount: 100, date: '15/08/2026' }), false) // รูปแบบวันที่ต้องเป็น YYYY-MM-DD
})

console.log(`\n${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
