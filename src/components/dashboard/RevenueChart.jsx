import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { formatCurrency } from '../../utils/format'

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const point = payload[0].payload
  return (
    <div className="rounded-xl border border-gray-100 bg-surface px-3 py-2 text-xs shadow-card">
      <p className="font-medium text-gray-500">{point.label}</p>
      <p className="mt-0.5 font-bold text-success-700">{formatCurrency(point.total)}</p>
    </div>
  )
}

/** data: [{ date, label, total }] — เช่นจาก buildLast7DaysSeries() ใน utils/dashboardMetrics.js */
export default function RevenueChart({ data }) {
  return (
    <div className="h-40 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#15805a" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#15805a" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: '#9ca3af' }}
          />
          <Tooltip content={<ChartTooltip />} />
          <Area
            type="monotone"
            dataKey="total"
            stroke="#15805a"
            strokeWidth={2}
            fill="url(#revenueFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
