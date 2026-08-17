import { useNavigate } from 'react-router-dom'
import { Camera, Wallet } from 'lucide-react'

// รายการตัวเลือก "เพิ่มรายรับ" — ใช้ร่วมกันทั้ง FAB บนมือถือ (Layout.jsx) และปุ่มเด่นบน Dashboard
// เพื่อไม่ให้ต้องเขียนปุ่ม/route เดิมซ้ำสองที่
const OPTIONS = [
  { to: '/record/transfer', label: 'สแกนสลิป', Icon: Camera },
  { to: '/record/cash', label: 'เงินสด', Icon: Wallet },
]

export default function AddRevenueMenu({ onNavigate, className = '' }) {
  const navigate = useNavigate()

  return (
    <div className={`flex gap-2 rounded-2xl border border-gray-100 bg-surface p-2 shadow-card ${className}`}>
      {OPTIONS.map(({ to, label, Icon }) => (
        <button
          key={to}
          type="button"
          onClick={() => {
            navigate(to)
            onNavigate?.()
          }}
          className="flex flex-1 flex-col items-center gap-1 rounded-xl px-3 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <Icon size={22} aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  )
}
