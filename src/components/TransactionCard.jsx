import { useNavigate } from 'react-router-dom'
import Badge from './ui/Badge'
import { formatCurrency, formatDateThai, PAYMENT_METHOD_LABEL } from '../utils/format'

export default function TransactionCard({ transaction }) {
  const navigate = useNavigate()
  const tx = transaction

  return (
    <button
      onClick={() => navigate(`/history/${tx.transaction_id}`)}
      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-surface px-4 py-3.5 text-left shadow-card active:scale-[0.99]"
    >
      <div className="min-w-0">
        <div className="mb-1 flex items-center gap-2">
          <Badge tone={tx.payment_method === 'cash' ? 'primary' : 'neutral'}>
            {tx.payment_method === 'cash' ? '💵' : '🏦'} {PAYMENT_METHOD_LABEL[tx.payment_method] || tx.payment_method}
          </Badge>
          <span className="text-xs text-gray-400">
            {formatDateThai(tx.date)} · {tx.time}
          </span>
        </div>
        <p className="truncate text-sm text-gray-500">
          {tx.payment_method === 'transfer' ? tx.bank || '-' : tx.description || 'ไม่มีรายละเอียด'}
        </p>
      </div>
      <p className="shrink-0 text-lg font-bold text-gray-900">{formatCurrency(tx.amount)}</p>
    </button>
  )
}
