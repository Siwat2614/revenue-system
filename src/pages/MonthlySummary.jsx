import { useEffect, useState } from 'react'
import { CalendarDays, Landmark, Wallet } from 'lucide-react'
import { useApp } from '../context/AppContext'
import ErrorMessage from '../components/ErrorMessage'
import RevenueCard from '../components/RevenueCard'
import PageHeader from '../components/ui/PageHeader'
import Select from '../components/ui/Select'
import Card from '../components/ui/Card'
import { SkeletonCard } from '../components/ui/Skeleton'
import RevenueChart from '../components/dashboard/RevenueChart'
import { getMonthlySummary } from '../services/transactionService'

const THAI_MONTHS = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
]

export default function MonthlySummary() {
  const { currentBusiness } = useApp()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const load = () => {
    if (!currentBusiness) return
    setLoading(true)
    setError(null)
    getMonthlySummary(currentBusiness.business_id, year, month)
      .then(setSummary)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [currentBusiness, year, month])

  if (!currentBusiness) return <ErrorMessage message="กรุณาเลือกธุรกิจ" />

  const dailyChartData = (summary?.daily || []).map((d) => ({
    date: d.date,
    label: String(new Date(`${d.date}T00:00:00`).getDate()),
    total: d.total,
  }))

  return (
    <div className="space-y-4">
      <PageHeader
        title="สรุปรายรับ"
        action={
          <div className="flex gap-2">
            <Select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="text-sm">
              {THAI_MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </Select>
            <Select value={year} onChange={(e) => setYear(Number(e.target.value))} className="text-sm">
              {[year - 1, year, year + 1].map((y) => (
                <option key={y} value={y}>
                  {y + 543}
                </option>
              ))}
            </Select>
          </div>
        }
      />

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

      {summary && !loading && (
        <>
          <RevenueCard
            icon={<CalendarDays size={16} aria-hidden="true" />}
            label={`รายรับรวม ${THAI_MONTHS[month - 1]} ${year + 543}`}
            amount={summary.total}
            tone="success"
            count={summary.count}
          />
          <div className="grid grid-cols-2 gap-3">
            <RevenueCard icon={<Landmark size={16} aria-hidden="true" />} label="เงินโอน" amount={summary.transfer_total} />
            <RevenueCard icon={<Wallet size={16} aria-hidden="true" />} label="เงินสด" amount={summary.cash_total} />
          </div>

          {dailyChartData.length > 0 && (
            <Card className="p-4">
              <p className="mb-3 text-sm font-medium text-gray-600">รายรับรายวัน</p>
              <RevenueChart data={dailyChartData} />
            </Card>
          )}
        </>
      )}
    </div>
  )
}
