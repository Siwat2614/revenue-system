import { useNavigate } from 'react-router-dom'
import { Receipt } from 'lucide-react'
import TransactionCard from './TransactionCard'
import EmptyState from './ui/EmptyState'
import Badge from './ui/Badge'
import { formatCurrency, formatDateThai, PAYMENT_METHOD_LABEL } from '../utils/format'

export default function TransactionTable({ transactions }) {
  const navigate = useNavigate()

  if (!transactions || transactions.length === 0) {
    return (
      <EmptyState
        icon={<Receipt size={32} className="text-gray-300" />}
        title="ยังไม่มีรายการรายรับ"
        description="เมื่อมีรายการ รายการจะแสดงที่นี่"
      />
    )
  }

  return (
    <>
      {/* Mobile: Card list */}
      <div className="space-y-2.5 md:hidden">
        {transactions.map((tx) => (
          <TransactionCard key={tx.transaction_id} transaction={tx} />
        ))}
      </div>

      {/* Desktop: Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-gray-100 bg-surface shadow-card md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-3 font-medium">วันที่</th>
              <th className="px-4 py-3 font-medium">เวลา</th>
              <th className="px-4 py-3 font-medium">วิธีรับเงิน</th>
              <th className="px-4 py-3 font-medium">รายละเอียด</th>
              <th className="px-4 py-3 text-right font-medium">จำนวนเงิน</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {transactions.map((tx) => (
              <tr
                key={tx.transaction_id}
                onClick={() => navigate(`/history/${tx.transaction_id}`)}
                className="cursor-pointer hover:bg-gray-50"
              >
                <td className="px-4 py-3 text-gray-700">{formatDateThai(tx.date)}</td>
                <td className="px-4 py-3 text-gray-500">{tx.time}</td>
                <td className="px-4 py-3">
                  <Badge tone={tx.payment_method === 'cash' ? 'success' : 'neutral'}>
                    {PAYMENT_METHOD_LABEL[tx.payment_method] || tx.payment_method}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-gray-500">
                  {tx.payment_method === 'transfer' ? tx.bank || '-' : tx.description || '-'}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-success-700">
                  {formatCurrency(tx.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
