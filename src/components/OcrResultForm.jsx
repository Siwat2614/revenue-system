import { useState } from 'react'
import { validateAmount } from '../utils/validation'
import MoneyInput from './ui/MoneyInput'
import Input from './ui/Input'
import Button from './ui/Button'

export default function OcrResultForm({ initialData, previewUrl, onConfirm, onCancel, submitting }) {
  const [form, setForm] = useState({
    amount: initialData.amount ?? '',
    date: initialData.date || '',
    time: initialData.time || '',
    bank: initialData.bank || '',
    payer_name: initialData.payer_name || '',
    reference_number: initialData.reference_number || '',
    description: '',
  })
  const [error, setError] = useState(null)

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = (e) => {
    e.preventDefault()
    const amountError = validateAmount(form.amount)
    if (amountError) {
      setError(amountError)
      return
    }
    if (!form.date) {
      setError('กรุณากรอกวันที่')
      return
    }
    setError(null)
    onConfirm({ ...form, amount: Number(form.amount) })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-lg font-bold text-gray-900">ตรวจสอบข้อมูลสลิป</h2>
      <p className="text-sm text-gray-500">
        OCR อ่านข้อมูลให้อัตโนมัติ กรุณาตรวจสอบความถูกต้องก่อนบันทึก แก้ไขได้ทุกช่อง
      </p>

      {previewUrl && (
        <img
          src={previewUrl}
          alt="สลิปที่อัปโหลด"
          className="max-h-64 w-full rounded-xl border border-gray-100 object-contain bg-gray-50"
        />
      )}

      <MoneyInput label="จำนวนเงิน" value={form.amount} onChange={(v) => setForm((f) => ({ ...f, amount: v }))} error={error} />
      <Input label="วันที่" type="date" value={form.date} onChange={update('date')} />
      <Input label="เวลา" type="time" value={form.time} onChange={update('time')} />
      <Input label="ธนาคาร" value={form.bank} onChange={update('bank')} placeholder="เช่น KBank" />
      <Input label="ชื่อผู้โอน" value={form.payer_name} onChange={update('payer_name')} placeholder="เช่น Somchai" />
      <Input label="เลขอ้างอิง" value={form.reference_number} onChange={update('reference_number')} />
      <Input label="รายละเอียด" value={form.description} onChange={update('description')} hint="ไม่จำเป็น" />

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="secondary" size="lg" className="flex-1" onClick={onCancel}>
          แก้ไข
        </Button>
        <Button type="submit" size="lg" className="flex-1" disabled={submitting}>
          {submitting ? 'กำลังบันทึก...' : 'ยืนยันการบันทึก'}
        </Button>
      </div>
    </form>
  )
}
