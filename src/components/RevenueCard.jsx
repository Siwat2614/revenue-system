import { formatCurrency } from '../utils/format'

export default function RevenueCard({ icon, label, amount, count, tone = 'default', onClick }) {
  const isPrimary = tone === 'primary'
  const Tag = onClick ? 'button' : 'div'

  const surfaceClasses = isPrimary
    ? 'border-primary-700 bg-primary-700'
    : 'border-gray-100 bg-surface'

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`rounded-2xl border p-4 text-left shadow-card ${surfaceClasses} ${
        onClick ? 'w-full active:scale-[0.99]' : ''
      }`}
    >
      <div className={`flex items-center gap-2 text-sm ${isPrimary ? 'text-primary-100' : 'text-gray-500'}`}>
        {icon && <span aria-hidden="true">{icon}</span>}
        <span>{label}</span>
      </div>
      <p className={`mt-1 text-3xl font-extrabold tracking-tight ${isPrimary ? 'text-white' : 'text-gray-900'}`}>
        {formatCurrency(amount)}
      </p>
      {count !== undefined && (
        <p className={`mt-1 text-xs ${isPrimary ? 'text-primary-100' : 'text-gray-400'}`}>{count} รายการ</p>
      )}
    </Tag>
  )
}
