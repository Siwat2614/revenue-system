import { useEffect, useState } from 'react'
import { useApp } from '../context/AppContext'
import ErrorMessage from '../components/ErrorMessage'
import RevenueCard from '../components/RevenueCard'
import PageHeader from '../components/ui/PageHeader'
import Select from '../components/ui/Select'
import Card from '../components/ui/Card'
import { SkeletonCard } from '../components/ui/Skeleton'
import { getMonthlySummary } from '../services/transactionService'
import { formatCurrency } from '../utils/format'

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

  const maxDaily = summary?.daily ? Math.max(1, ...summary.daily.map((d) => d.total)) : 1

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
            icon="🗓️"
            label={`รายรับรวม ${THAI_MONTHS[month - 1]} ${year + 543}`}
            amount={summary.total}
            tone="primary"
            count={summary.count}
          />
          <div className="grid grid-cols-2 gap-3">
            <RevenueCard icon="🏦" label="เงินโอน" amount={summary.transfer_total} />
            <RevenueCard icon="💵" label="เงินสด" amount={summary.cash_total} />
          </div>

          {summary.daily && summary.daily.length > 0 && (
            <Card className="p-4">
              <p className="mb-3 text-sm font-medium text-gray-600">รายรับรายวัน</p>
              <div className="flex h-32 items-end gap-1">
                {summary.daily.map((d) => (
                  <div key={d.date} className="flex-1" title={`${d.date}: ${formatCurrency(d.total)}`}>
                    <div
                      className="rounded-t bg-primary-500"
                      style={{ height: `${Math.max(2, (d.total / maxDaily) * 100)}%` }}
                    />
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
