import { useEffect, useState } from 'react'

/**
 * ช่องกรอกจำนวนเงิน — แสดงผลแบบมีคอมมาและทศนิยม 2 ตำแหน่ง (฿ 1,250.00)
 * แต่ค่าที่ส่งออกผ่าน onChange เป็นตัวเลขล้วน (1250) สำหรับส่งต่อไป Backend
 */
export default function MoneyInput({ label, value, onChange, error, id, autoFocus, ...props }) {
  const [focused, setFocused] = useState(false)
  const [rawText, setRawText] = useState(value === '' || value === null || value === undefined ? '' : String(value))

  useEffect(() => {
    if (!focused) {
      setRawText(value === '' || value === null || value === undefined ? '' : String(value))
    }
  }, [value, focused])

  const displayValue = focused
    ? rawText
    : value === '' || value === null || value === undefined || Number.isNaN(Number(value))
      ? ''
      : Number(value).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  const handleChange = (e) => {
    const next = e.target.value
    if (next !== '' && !/^\d*\.?\d{0,2}$/.test(next)) return
    setRawText(next)
    onChange(next === '' ? '' : Number(next))
  }

  return (
    <label className="block" htmlFor={id}>
      {label && <span className="mb-1.5 block text-sm font-medium text-gray-700">{label}</span>}
      <div className="relative">
        <span
          className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-xl font-semibold text-gray-400"
          aria-hidden="true"
        >
          ฿
        </span>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          value={displayValue}
          onChange={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoFocus={autoFocus}
          placeholder="0.00"
          aria-invalid={error ? 'true' : undefined}
          className={`w-full rounded-xl border bg-white py-3.5 pl-10 pr-3 text-2xl font-bold text-gray-900 transition focus:outline-none focus:ring-2 ${
            error
              ? 'border-danger-600 focus:border-danger-600 focus:ring-danger-100'
              : 'border-gray-300 focus:border-primary-500 focus:ring-primary-100'
          }`}
          {...props}
        />
      </div>
      {error && <p className="mt-1.5 text-sm text-danger-600">{error}</p>}
    </label>
  )
}
