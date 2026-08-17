import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import BusinessSelector from '../components/BusinessSelector'
import RevenueCard from '../components/RevenueCard'
import CreateBusinessModal from '../components/CreateBusinessModal'
import ErrorMessage from '../components/ErrorMessage'
import EmptyState from '../components/ui/EmptyState'
import Button from '../components/ui/Button'
import { SkeletonCard } from '../components/ui/Skeleton'
import { getDashboard, getMonthlySummary } from '../services/transactionService'
import { formatCurrency } from '../utils/format'

export default function Dashboard() {
  const { currentBusiness, hasNoBusiness, loadingBusinesses } = useApp()
  const navigate = useNavigate()
  const [dashboard, setDashboard] = useState(null)
  const [monthSummary, setMonthSummary] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [showCreateModal, setShowCreateModal] = useState(false)

  const load = () => {
    if (!currentBusiness) return
    setLoading(true)
    setError(null)
    const now = new Date()
    Promise.all([
      getDashboard(currentBusiness.business_id),
      getMonthlySummary(currentBusiness.business_id, now.getFullYear(), now.getMonth() + 1),
    ])
      .then(([dashboardData, summaryData]) => {
        setDashboard(dashboardData)
        setMonthSummary(summaryData)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [currentBusiness])

  if (loadingBusinesses) {
    return (
      <div className="space-y-4">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    )
  }

  if (hasNoBusiness) {
    return (
      <>
        <EmptyState
          icon="🏪"
          title="ยังไม่มีธุรกิจ"
          description="เพิ่มธุรกิจแรกเพื่อเริ่มบันทึกรายรับ"
          action={<Button onClick={() => setShowCreateModal(true)}>+ เพิ่มธุรกิจ</Button>}
        />
        <CreateBusinessModal open={showCreateModal} onClose={() => setShowCreateModal(false)} />
      </>
    )
  }

  return (
    <div className="space-y-5">
      <BusinessSelector />

      {loading && (
        <div className="space-y-3">
          <SkeletonCard />
          <div className="grid grid-cols-2 gap-3">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        </div>
      )}

      {error && <ErrorMessage message={error} onRetry={load} />}

      {dashboard && monthSummary && !loading && (
        <>
          <RevenueCard
            icon="📅"
            label="รายรับวันนี้"
            amount={dashboard.today_total}
            count={dashboard.today_count}
            tone="primary"
          />

          <button
            onClick={() => navigate('/summary')}
            className="w-full rounded-2xl border border-gray-100 bg-surface p-4 text-left shadow-card active:scale-[0.99]"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">🗓️ รายรับเดือนนี้</span>
              <MonthComparisonBadge percent={monthSummary.revenue_change_percent} />
            </div>
            <p className="mt-1 text-2xl font-extrabold tracking-tight text-gray-900">
              {formatCurrency(monthSummary.current_revenue)}
            </p>
          </button>

          <div className="grid grid-cols-2 gap-3">
            <RevenueCard icon="🏦" label="เงินโอน" amount={dashboard.today_transfer} />
            <RevenueCard icon="💵" label="เงินสด" amount={dashboard.today_cash} />
          </div>
        </>
      )}

      <div className="space-y-3 pt-2">
        <p className="text-sm font-medium text-gray-500">บันทึกรายรับ</p>
        <button
          onClick={() => navigate('/record/transfer')}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary-600 py-4 text-lg font-bold text-white shadow-card transition active:scale-[0.99] hover:bg-primary-700"
        >
          <span aria-hidden="true">📷</span> สแกนสลิป
        </button>
        <button
          onClick={() => navigate('/record/cash')}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-primary-600 bg-white py-4 text-lg font-bold text-primary-700 transition active:scale-[0.99] hover:bg-primary-50"
        >
          <span aria-hidden="true">💵</span> เงินสด
        </button>
      </div>
    </div>
  )
}

function MonthComparisonBadge({ percent }) {
  if (percent === null || percent === undefined) {
    return <span className="text-xs text-gray-400">ไม่มีข้อมูลเดือนก่อน</span>
  }
  if (percent === 0) {
    return <span className="text-xs font-medium text-gray-500">รายรับเท่าเดิม</span>
  }
  const isUp = percent > 0
  return (
    <span className={`text-xs font-semibold ${isUp ? 'text-success-700' : 'text-danger-600'}`}>
      {isUp ? '↑' : '↓'} {Math.abs(percent).toLocaleString('th-TH', { maximumFractionDigits: 2 })}%{' '}
      {isUp ? 'เพิ่มขึ้น' : 'ลดลง'}จากเดือนก่อน
    </span>
  )
}
