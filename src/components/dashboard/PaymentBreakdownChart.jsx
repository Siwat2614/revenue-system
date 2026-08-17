import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { formatCurrency } from '../../utils/format'

const COLORS = { transfer: '#2563eb', cash: '#15805a' }

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const item = payload[0]
  return (
    <div className="rounded-xl border border-gray-100 bg-surface px-3 py-2 text-xs shadow-card">
      <p className="font-medium text-gray-500">{item.name}</p>
      <p className="mt-0.5 font-bold text-gray-900">{formatCurrency(item.value)}</p>
    </div>
  )
}

/** cash, transfer: number (เช่น dashboard.today_cash / dashboard.today_transfer) */
export default function PaymentBreakdownChart({ cash, transfer }) {
  const data = [
    { key: 'transfer', name: 'เงินโอน', value: transfer || 0 },
    { key: 'cash', name: 'เงินสด', value: cash || 0 },
  ]
  const hasData = data.some((d) => d.value > 0)

  return (
    <div className="flex items-center gap-4">
      <div className="h-28 w-28 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={hasData ? data : [{ key: 'empty', name: 'ยังไม่มีรายรับ', value: 1 }]}
              dataKey="value"
              nameKey="name"
              innerRadius={34}
              outerRadius={54}
              paddingAngle={hasData ? 3 : 0}
              stroke="none"
            >
              {(hasData ? data : [{ key: 'empty' }]).map((entry) => (
                <Cell key={entry.key} fill={hasData ? COLORS[entry.key] : '#e5e7eb'} />
              ))}
            </Pie>
            {hasData && <Tooltip content={<ChartTooltip />} />}
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="space-y-2 text-sm">
        {data.map((d) => (
          <div key={d.key} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[d.key] }} />
            <span className="text-gray-500">{d.name}</span>
            <span className="font-semibold text-gray-900">{formatCurrency(d.value)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
