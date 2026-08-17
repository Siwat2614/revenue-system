import { formatCurrency } from '../utils/format'

const TONE_CLASSES = {
  // tone='success' — ใช้กับยอดเงิน/รายรับ (การ์ดเด่นสีเขียว) ตาม design direction "เงินเข้า = สีเขียว"
  success: {
    surface: 'border-success-700 bg-success-700',
    meta: 'text-success-100',
    amount: 'text-white',
    count: 'text-success-100',
  },
  // tone='primary' — สีน้ำเงิน สำหรับเน้นที่ไม่ใช่ยอดเงินโดยตรง (เผื่อใช้ในอนาคต)
  primary: {
    surface: 'border-primary-700 bg-primary-700',
    meta: 'text-primary-100',
    amount: 'text-white',
    count: 'text-primary-100',
  },
  default: {
    surface: 'border-gray-100 bg-surface',
    meta: 'text-gray-500',
    amount: 'text-gray-900',
    count: 'text-gray-400',
  },
}

export default function RevenueCard({
  icon,
  label,
  amount,
  count,
  tone = 'default',
  onClick,
  formatValue = formatCurrency,
  size = 'lg',
}) {
  const classes = TONE_CLASSES[tone] || TONE_CLASSES.default
  const Tag = onClick ? 'button' : 'div'
  const amountSizeClass = size === 'sm' ? 'text-2xl' : 'text-3xl'

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`rounded-2xl border p-4 text-left shadow-card ${classes.surface} ${
        onClick ? 'w-full active:scale-[0.99]' : ''
      }`}
    >
      <div className={`flex items-center gap-2 text-sm ${classes.meta}`}>
        {icon && (
          <span className="shrink-0" aria-hidden="true">
            {icon}
          </span>
        )}
        <span>{label}</span>
      </div>
      <p className={`mt-1 font-extrabold tracking-tight ${amountSizeClass} ${classes.amount}`}>
        {formatValue(amount)}
      </p>
      {count !== undefined && <p className={`mt-1 text-xs ${classes.count}`}>{count} รายการ</p>}
    </Tag>
  )
}
