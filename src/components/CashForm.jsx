import { useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { todayDateInput, nowTimeInput } from '../utils/format'
import { validateAmount } from '../utils/validation'
import MoneyInput from './ui/MoneyInput'
import Input from './ui/Input'
import Button from './ui/Button'

export default function CashForm({ onSubmit, submitting }) {
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayDateInput())
  const [time, setTime] = useState(nowTimeInput())
  const [description, setDescription] = useState('')
  const [error, setError] = useState(null)

  const handleSubmit = (e) => {
    e.preventDefault()
    const amountError = validateAmount(amount)
    if (amountError) {
      setError(amountError)
      return
    }
    setError(null)
    onSubmit({ amount: Number(amount), date, time, description })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <MoneyInput label="จำนวนเงิน" value={amount} onChange={setAmount} error={error} autoFocus />

      <div className="grid grid-cols-2 gap-3">
        <Input label="วันที่" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <Input label="เวลา" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      </div>

      <Input
        label="รายละเอียด"
        type="text"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="เช่น ขายหน้าร้าน"
        hint="ไม่จำเป็น"
      />

      <Button type="submit" size="lg" disabled={submitting} className="w-full">
        {submitting ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <Check size={18} aria-hidden="true" />}
        {submitting ? 'กำลังบันทึก...' : 'บันทึกรายรับ'}
      </Button>
    </form>
  )
}
