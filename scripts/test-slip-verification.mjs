/**
 * Unit test แบบ plain Node สำหรับ src/services/slipVerificationService.js
 * รันด้วย: node scripts/test-slip-verification.mjs
 */
import assert from 'node:assert/strict'
import { verifySlip } from '../src/services/slipVerificationService.js'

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

const today = new Date().toISOString().slice(0, 10)

test('ข้อมูลครบทุกด้าน (amount+date+bank+ref, วันที่วันนี้) -> verified', () => {
  const r = verifySlip({
    amount: 79,
    date: today,
    time: '20:15',
    bank: 'KBank',
    payer_name: 'นาย ศิวัช น',
    reference_number: '016227201520BPP14880',
    description: '',
  })
  assert.equal(r.status, 'verified')
  assert.deepEqual(r.reasons, [])
})

test('ไม่มี bank/reference_number -> manual_confirmation (ต้องไม่บันทึกอัตโนมัติ)', () => {
  const r = verifySlip({
    amount: 79,
    date: today,
    time: '',
    bank: '',
    payer_name: '',
    reference_number: '',
    description: '',
  })
  assert.equal(r.status, 'manual_confirmation')
  assert.ok(r.reasons.length > 0)
})

test('ไม่มี amount -> invalid (ห้ามบันทึกไม่ว่ากรณีใด)', () => {
  const r = verifySlip({ amount: null, date: today, bank: 'SCB', reference_number: 'ABC12345' })
  assert.equal(r.status, 'invalid')
  assert.ok(r.reasons.includes('อ่านจำนวนเงินจากสลิปไม่ได้'))
})

test('ไม่มี date -> invalid', () => {
  const r = verifySlip({ amount: 100, date: null, bank: 'SCB', reference_number: 'ABC12345' })
  assert.equal(r.status, 'invalid')
  assert.ok(r.reasons.includes('อ่านวันที่จากสลิปไม่ได้'))
})

test('amount = 0 -> invalid (ต้องมากกว่า 0)', () => {
  const r = verifySlip({ amount: 0, date: today, bank: 'SCB', reference_number: 'ABC12345' })
  assert.equal(r.status, 'invalid')
})

test('วันที่ในอนาคตไกลเกินไป -> manual_confirmation (ไม่ถือว่า invalid เพราะยังมี amount/date)', () => {
  const future = new Date()
  future.setDate(future.getDate() + 30)
  const r = verifySlip({
    amount: 100,
    date: future.toISOString().slice(0, 10),
    bank: 'SCB',
    reference_number: 'ABC12345',
  })
  assert.equal(r.status, 'manual_confirmation')
})

test('checks object ต้องมีครบทุกฟิลด์ที่ตรวจ', () => {
  const r = verifySlip({ amount: 100, date: today, bank: 'SCB', reference_number: 'ABC12345' })
  assert.ok('hasAmount' in r.checks)
  assert.ok('hasDate' in r.checks)
  assert.ok('dateReasonable' in r.checks)
  assert.ok('hasBank' in r.checks)
  assert.ok('hasReferenceNumber' in r.checks)
  assert.ok('hasPayerName' in r.checks)
})

console.log(`\n${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
