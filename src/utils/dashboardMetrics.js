/**
 * dashboardMetrics.js
 * ฟังก์ชันล้วน ๆ (pure, ไม่มี API call) สำหรับแปลงข้อมูลที่ได้จาก transactionService ที่มีอยู่แล้ว
 * ให้อยู่ในรูปที่ Dashboard ใช้แสดงกราฟ/สถิติเพิ่มเติมได้ โดยไม่ต้องเพิ่ม backend endpoint ใหม่
 */

function toIsoDate(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/**
 * สร้างข้อมูลรายรับย้อนหลัง 7 วัน (รวมวันนี้) จาก daily array ของ getMonthlySummary
 * getMonthlySummary คืนแค่ daily ของเดือนปัจจุบัน (sparse — มีเฉพาะวันที่มีรายการ) จึงต้องรับ
 * previousMonthDaily เพิ่มเผื่อช่วง 7 วันย้อนหลังคาบเกี่ยวไปเดือนก่อน (เช่น วันที่ 1-6 ของเดือน)
 * วันที่ไม่มีรายการ = 0 (ไม่ใช่ null) เพื่อให้กราฟแสดงเส้น/แท่งต่อเนื่องได้
 */
export function buildLast7DaysSeries(currentMonthDaily = [], previousMonthDaily = [], today = new Date()) {
  const totalByDate = new Map()
  for (const d of currentMonthDaily) totalByDate.set(d.date, d.total)
  for (const d of previousMonthDaily) totalByDate.set(d.date, d.total)

  const days = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const iso = toIsoDate(d)
    days.push({
      date: iso,
      label: `${d.getDate()}/${d.getMonth() + 1}`,
      total: totalByDate.get(iso) || 0,
    })
  }
  return days
}

/** true เมื่อช่วง 7 วันย้อนหลังจากวันนี้อาจคาบเกี่ยวไปเดือนก่อนหน้า (ไว้ตัดสินใจว่าต้องยิง getMonthlySummary เพิ่มหรือไม่) */
export function needsPreviousMonthForLast7Days(today = new Date()) {
  return today.getDate() < 7
}

/** ยอดเฉลี่ยต่อรายการ — ป้องกันหารด้วยศูนย์ */
export function averagePerTransaction(total, count) {
  if (!count) return 0
  return total / count
}
