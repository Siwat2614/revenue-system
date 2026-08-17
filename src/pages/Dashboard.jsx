import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, Plus, Receipt, TrendingDown, TrendingUp, Wallet2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import BusinessSelector from '../components/BusinessSelector'
import RevenueCard from '../components/RevenueCard'
import TransactionCard from '../components/TransactionCard'
import AddRevenueMenu from '../components/AddRevenueMenu'
import CreateBusinessModal from '../components/CreateBusinessModal'
import ErrorMessage from '../components/ErrorMessage'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'
import Button from '../components/ui/Button'
import { SkeletonCard } from '../components/ui/Skeleton'
import RevenueChart from '../components/dashboard/RevenueChart'
import PaymentBreakdownChart from '../components/dashboard/PaymentBreakdownChart'
import { getDashboard, getMonthlySummary, getTransactions } from '../services/transactionService'
import { formatCurrency } from '../utils/format'
import { averagePerTransaction, buildLast7DaysSeries, needsPreviousMonthForLast7Days } from '../utils/dashboardMetrics'

export default function Dashboard() {
  const { currentBusiness, hasNoBusiness, loadingBusinesses } = useApp()
  const navigate = useNavigate()
  const [dashboard, setDashboard] = useState(null)
  const [monthSummary, setMonthSummary] = useState(null)
  const [recentTransactions, setRecentTransactions] = useState([])
  const [last7Days, setLast7Days] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [addMenuOpen, setAddMenuOpen] = useState(false)

  const load = () => {
    if (!currentBusiness) return
    setLoading(true)
    setError(null)
    const now = new Date()
    const businessId = currentBusiness.business_id

    const calls = [
      getDashboard(businessId),
      getMonthlySummary(businessId, now.getFullYear(), now.getMonth() + 1),
      getTransactions(businessId, {}),
    ]
    // ช่วง 7 วันย้อนหลังอาจคาบเกี่ยวไปเดือนก่อนหน้า (เช่น วันที่ 1-6 ของเดือน) — ยิง getMonthlySummary
    // ของเดือนก่อนเพิ่มเฉพาะตอนจำเป็นเท่านั้น ไม่มี endpoint ใหม่ ใช้ service เดิมที่มีอยู่แล้ว
    if (needsPreviousMonthForLast7Days(now)) {
      const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      calls.push(getMonthlySummary(businessId, prevMonthDate.getFullYear(), prevMonthDate.getMonth() + 1))
    }

    Promise.all(calls)
      .then(([dashboardData, summaryData, transactionsData, prevSummaryData]) => {
        setDashboard(dashboardData)
        setMonthSummary(summaryData)
        setLast7Days(buildLast7DaysSeries(summaryData.daily, prevSummaryData?.daily, now))
        setRecentTransactions(
          [...transactionsData]
            .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
            .slice(0, 5),
        )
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <BusinessSelector />

        {/* ปุ่ม "+ เพิ่มรายรับ" ต้องเด่นที่สุดในหน้า Dashboard */}
        <div className="relative shrink-0">
          <button
            onClick={() => setAddMenuOpen((v) => !v)}
            aria-expanded={addMenuOpen}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary-600 px-5 py-3 text-base font-bold text-white shadow-card transition hover:bg-primary-700 active:scale-[0.99] sm:w-auto"
          >
            <Plus size={20} aria-hidden="true" />
            เพิ่มรายรับ
          </button>
          {addMenuOpen && (
            <div className="absolute right-0 top-full z-20 mt-2 w-64">
              <AddRevenueMenu onNavigate={() => setAddMenuOpen(false)} />
            </div>
          )}
        </div>
      </div>

      {loading && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        </div>
      )}

      {error && <ErrorMessage message={error} onRetry={load} />}

      {dashboard && monthSummary && !loading && (
        <>
          {/* 4 stat tiles: รายรับวันนี้ / รายรับเดือนนี้ / จำนวนรายการ / ค่าเฉลี่ยต่อรายการ */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <RevenueCard
              icon={<CalendarDays size={16} aria-hidden="true" />}
              label="รายรับวันนี้"
              amount={dashboard.today_total}
              count={dashboard.today_count}
              tone="success"
            />

            <button
              onClick={() => navigate('/summary')}
              className="rounded-2xl border border-gray-100 bg-surface p-4 text-left shadow-card active:scale-[0.99]"
            >
              <div className="flex items-center justify-between gap-2 text-sm text-gray-500">
                <span className="flex items-center gap-1.5">
                  <CalendarDays size={16} aria-hidden="true" />
                  รายรับเดือนนี้
                </span>
              </div>
              <p className="mt-1 text-3xl font-extrabold tracking-tight text-gray-900">
                {formatCurrency(monthSummary.current_revenue)}
              </p>
              <MonthComparisonBadge percent={monthSummary.revenue_change_percent} />
            </button>

            <RevenueCard
              icon={<Receipt size={16} aria-hidden="true" />}
              label="จำนวนรายการ"
              amount={dashboard.today_count}
              formatValue={(n) => String(n ?? 0)}
            />

            <RevenueCard
              icon={<Wallet2 size={16} aria-hidden="true" />}
              label="เฉลี่ยต่อรายการ"
              amount={averagePerTransaction(dashboard.today_total, dashboard.today_count)}
            />
          </div>

          {/* กราฟรายรับย้อนหลัง 7 วัน + breakdown เงินโอน/เงินสด */}
          <div className="grid gap-3 md:grid-cols-5">
            <Card className="p-4 md:col-span-3">
              <p className="mb-2 text-sm font-medium text-gray-600">รายรับย้อนหลัง 7 วัน</p>
              <RevenueChart data={last7Days} />
            </Card>
            <Card className="p-4 md:col-span-2">
              <p className="mb-3 text-sm font-medium text-gray-600">แยกตามวิธีรับเงิน (วันนี้)</p>
              <PaymentBreakdownChart cash={dashboard.today_cash} transfer={dashboard.today_transfer} />
            </Card>
          </div>

          {/* รายการล่าสุด */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-600">รายการล่าสุด</p>
              <button
                onClick={() => navigate('/history')}
                className="text-sm font-medium text-primary-700 hover:underline"
              >
                ดูทั้งหมด
              </button>
            </div>
            {recentTransactions.length === 0 ? (
              <EmptyState
                icon={<Receipt size={28} className="text-gray-300" />}
                title="ยังไม่มีรายการ"
                description="เริ่มบันทึกรายรับแรกของคุณได้เลย"
              />
            ) : (
              <div className="space-y-2">
                {recentTransactions.map((tx) => (
                  <TransactionCard key={tx.transaction_id} transaction={tx} />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

function MonthComparisonBadge({ percent }) {
  if (percent === null || percent === undefined) {
    return <span className="mt-1 block text-xs text-gray-400">ไม่มีข้อมูลเดือนก่อน</span>
  }
  if (percent === 0) {
    return <span className="mt-1 block text-xs font-medium text-gray-500">รายรับเท่าเดิม</span>
  }
  const isUp = percent > 0
  const Icon = isUp ? TrendingUp : TrendingDown
  return (
    <span
      className={`mt-1 flex items-center gap-1 text-xs font-semibold ${
        isUp ? 'text-success-700' : 'text-danger-600'
      }`}
    >
      <Icon size={13} aria-hidden="true" />
      {Math.abs(percent).toLocaleString('th-TH', { maximumFractionDigits: 2 })}% {isUp ? 'เพิ่มขึ้น' : 'ลดลง'}
      จากเดือนก่อน
    </span>
  )
}
