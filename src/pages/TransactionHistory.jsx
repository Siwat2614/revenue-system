import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { useApp } from '../context/AppContext'
import TransactionTable from '../components/TransactionTable'
import ErrorMessage from '../components/ErrorMessage'
import PageHeader from '../components/ui/PageHeader'
import Input from '../components/ui/Input'
import { SkeletonRow } from '../components/ui/Skeleton'
import Card from '../components/ui/Card'
import { getTransactions } from '../services/transactionService'
import { todayDateInput } from '../utils/format'

const DATE_FILTERS = [
  { v: 'all', l: 'ทั้งหมด' },
  { v: 'today', l: 'วันนี้' },
  { v: '7days', l: '7 วัน' },
  { v: 'month', l: 'เดือนนี้' },
]

const PAYMENT_FILTERS = [
  { v: 'all', l: 'ทั้งหมด' },
  { v: 'transfer', l: 'เงินโอน' },
  { v: 'cash', l: 'เงินสด' },
]

function isWithinDateFilter(dateStr, filter) {
  if (filter === 'all') return true
  const today = new Date(todayDateInput())
  const target = new Date(dateStr)
  if (filter === 'today') return dateStr === todayDateInput()
  if (filter === '7days') {
    const diffDays = (today - target) / (1000 * 60 * 60 * 24)
    return diffDays >= 0 && diffDays < 7
  }
  if (filter === 'month') {
    return dateStr.slice(0, 7) === todayDateInput().slice(0, 7)
  }
  return true
}

export default function TransactionHistory() {
  const { currentBusiness } = useApp()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [paymentFilter, setPaymentFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('all')

  const load = () => {
    if (!currentBusiness) return
    setLoading(true)
    setError(null)
    getTransactions(currentBusiness.business_id, {})
      .then((data) => setTransactions(data.sort((a, b) => (a.created_at < b.created_at ? 1 : -1))))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [currentBusiness])

  if (!currentBusiness) return <ErrorMessage message="กรุณาเลือกธุรกิจ" />

  const filtered = transactions.filter((tx) => {
    if (paymentFilter !== 'all' && tx.payment_method !== paymentFilter) return false
    if (!isWithinDateFilter(tx.date, dateFilter)) return false
    if (search) {
      const q = search.toLowerCase()
      const haystack = `${tx.bank || ''} ${tx.payer_name || ''} ${tx.description || ''} ${tx.reference_number || ''}`.toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  })

  return (
    <div className="space-y-4">
      <PageHeader title="ประวัติรายรับ" />

      <Card className="space-y-3 p-3 md:flex md:items-end md:gap-4 md:space-y-0 md:p-4">
        <div className="md:flex-1">
          <Input
            label="ค้นหา"
            placeholder="ธนาคาร, ผู้โอน, รายละเอียด, เลขอ้างอิง"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            prefix={<Search size={16} aria-hidden="true" />}
          />
        </div>

        <div>
          <p className="mb-1.5 text-sm font-medium text-gray-700">ช่วงเวลา</p>
          <div className="flex flex-wrap gap-2">
            {DATE_FILTERS.map((opt) => (
              <button
                key={opt.v}
                onClick={() => setDateFilter(opt.v)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                  dateFilter === opt.v ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {opt.l}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-sm font-medium text-gray-700">วิธีรับเงิน</p>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_FILTERS.map((opt) => (
              <button
                key={opt.v}
                onClick={() => setPaymentFilter(opt.v)}
                className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                  paymentFilter === opt.v ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {opt.l}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {loading && (
        <Card className="divide-y divide-gray-100">
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </Card>
      )}
      {error && <ErrorMessage message={error} onRetry={load} />}
      {!loading && !error && <TransactionTable transactions={filtered} />}
    </div>
  )
}
