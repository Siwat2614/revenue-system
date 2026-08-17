import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Landmark, Wallet } from 'lucide-react'
import { useApp } from '../context/AppContext'
import Loading from '../components/Loading'
import ErrorMessage from '../components/ErrorMessage'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import { getTransaction } from '../services/transactionService'
import { formatCurrency, formatDateThai, PAYMENT_METHOD_LABEL } from '../utils/format'

export default function TransactionDetail() {
  const { id } = useParams()
  const { currentBusiness } = useApp()
  const navigate = useNavigate()
  const [tx, setTx] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!currentBusiness) return
    setLoading(true)
    getTransaction(currentBusiness.business_id, id)
      .then(setTx)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [currentBusiness, id])

  if (loading) return <Loading />
  if (error) return <ErrorMessage message={error} />
  if (!tx) return null

  const rows = [['วันที่', formatDateThai(tx.date)], ['เวลา', tx.time || '-']]
  if (tx.payment_method === 'transfer') {
    rows.push(['ธนาคาร', tx.bank || '-'], ['ชื่อผู้โอน', tx.payer_name || '-'], ['เลขอ้างอิง', tx.reference_number || '-'])
  }
  rows.push(['รายละเอียด', tx.description || '-'])

  const isCash = tx.payment_method === 'cash'
  const MethodIcon = isCash ? Wallet : Landmark

  return (
    // มือถือ: หน้าเต็มปกติ | Desktop: ดูเป็น side panel ชิดขวา (ตำแหน่ง/เงา เท่านั้น — ไม่มี state/route ใหม่)
    <div className="mx-auto max-w-md space-y-4 md:fixed md:inset-y-0 md:right-0 md:z-30 md:mx-0 md:w-[420px] md:max-w-none md:animate-panel-in md:overflow-y-auto md:border-l md:border-gray-100 md:bg-surface md:p-6 md:shadow-2xl">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-sm font-medium text-primary-700 hover:text-primary-800"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        กลับ
      </button>

      <Card className="p-5 text-center">
        <Badge tone={isCash ? 'success' : 'neutral'}>
          <MethodIcon size={12} className="mr-1" aria-hidden="true" />
          {PAYMENT_METHOD_LABEL[tx.payment_method] || tx.payment_method}
        </Badge>
        <p className="mt-3 text-4xl font-extrabold tracking-tight text-success-700">{formatCurrency(tx.amount)}</p>
      </Card>

      <Card className="divide-y divide-gray-100">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 px-4 py-3 text-sm">
            <span className="text-gray-500">{label}</span>
            <span className="text-right font-medium text-gray-900">{value}</span>
          </div>
        ))}
      </Card>

      {tx.slip_url && (
        <div>
          <p className="mb-2 text-sm font-medium text-gray-600">รูปสลิป</p>
          <img src={tx.slip_url} alt="สลิปการโอนเงิน" className="w-full rounded-xl border border-gray-100" />
        </div>
      )}
    </div>
  )
}
