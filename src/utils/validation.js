export function validateAmount(value) {
  const n = Number(value)
  if (value === '' || value === null || value === undefined) return 'กรุณากรอกจำนวนเงิน'
  if (Number.isNaN(n)) return 'จำนวนเงินต้องเป็นตัวเลข'
  if (n <= 0) return 'จำนวนเงินต้องมากกว่า 0'
  return null
}

export function validateBusinessName(name, existingNames = []) {
  const trimmed = (name || '').trim()
  if (!trimmed) return 'กรุณากรอกชื่อธุรกิจ'
  if (trimmed.length > 90) return 'ชื่อธุรกิจยาวเกินไป (ไม่เกิน 90 ตัวอักษร)'
  // ป้องกันอักขระที่ Google Sheet ไม่รองรับในชื่อ Tab
  if (/[\\/?*[\]:]/.test(trimmed)) return 'ชื่อธุรกิจห้ามมีอักขระ \\ / ? * [ ] :'
  if (existingNames.some((n) => n.trim().toLowerCase() === trimmed.toLowerCase())) {
    return 'มีชื่อธุรกิจนี้อยู่แล้ว'
  }
  return null
}
