import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Loader2, RefreshCw } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useToast } from '../context/ToastContext'
import SlipUploader from '../components/SlipUploader'
import CashForm from '../components/CashForm'
import ErrorMessage from '../components/ErrorMessage'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import Input from '../components/ui/Input'
import MoneyInput from '../components/ui/MoneyInput'
import { validateAmount } from '../utils/validation'
import { extractSlipData } from '../services/ocrService'
import { verifySlip } from '../services/slipVerificationService'
import { uploadSlipImage } from '../services/slipStorageService'
import { createCashTransaction, createTransferTransaction } from '../services/transactionService'
import { formatCurrency } from '../utils/format'

export default function RecordRevenue() {
  const { type } = useParams() // 'cash' | 'transfer'
  const { currentBusiness } = useApp()
  const { showToast } = useToast()
  const navigate = useNavigate()

  // upload -> processing -> saving -> (เสร็จแล้วเด้งไปหน้าประวัติ) | failed | manual_confirm | duplicate
  const [step, setStep] = useState('upload')
  const [previewUrl, setPreviewUrl] = useState(null)
  const [progress, setProgress] = useState({ phase: 'loading', value: 0 })
  const [slipFile, setSlipFile] = useState(null)
  const [failReason, setFailReason] = useState(null)
  const [duplicateWarning, setDuplicateWarning] = useState(null)
  const [pendingData, setPendingData] = useState(null)

  if (!currentBusiness) {
    return <ErrorMessage message="กรุณาเลือกธุรกิจก่อนบันทึกรายรับ" />
  }

  const resetToUpload = () => {
    setStep('upload')
    setFailReason(null)
    setPreviewUrl(null)
    setSlipFile(null)
    setPendingData(null)
  }

  const handleFileSelected = async (file) => {
    setFailReason(null)
    setSlipFile(file)
    setPreviewUrl(URL.createObjectURL(file))
    setStep('processing')
    setProgress({ phase: 'loading', value: 0 })

    let extracted
    try {
      extracted = await extractSlipData(file, (value, phase) => {
        setProgress({ phase, value })
      })
    } catch {
      setPendingData({})
      setStep('manual_confirm')
      return
    }

    // ตรวจสอบข้อมูลที่ OCR อ่านได้ก่อนบันทึก — ไม่ใช่การยืนยันกับธนาคาร แค่ตรวจความครบถ้วน/
    // ความสมเหตุสมผลของข้อมูล ห้ามเดาหรือใช้ค่าปัจจุบันแทนข้อมูลที่อ่านไม่ได้
    const verification = verifySlip(extracted)

    if (verification.status === 'invalid') {
      // อ่าน amount/date (ฟิลด์บังคับของ backend) ไม่ได้ — ห้ามให้ผู้ใช้ยืนยันแล้วบันทึกไม่ว่ากรณีใด
      setPendingData(extracted)
      setStep('manual_confirm')
      return
    }

    if (verification.status === 'manual_confirmation') {
      setPendingData(extracted)
      setStep('manual_confirm')
      return
    }

    setPendingData(extracted)
    setStep('manual_confirm')
  }

  const saveTransfer = async (data, file, force) => {
    setStep('saving')
    try {
      // อัปโหลดรูปสลิปไป Google Drive เป็นทางเลือก (ไม่เกี่ยวกับ OCR) — ถ้าล้มเหลวไม่กระทบการบันทึกรายการ
      let slipUrl = ''
      if (file) {
        try {
          slipUrl = await uploadSlipImage(currentBusiness.business_id, file)
        } catch {
          slipUrl = ''
        }
      }

      const payload = {
        amount: data.amount,
        date: data.date,
        time: data.time || '',
        bank: data.bank || '',
        payer_name: data.payer_name || '',
        reference_number: data.reference_number || '',
        description: data.description || '',
        slip_url: slipUrl,
        force_duplicate: force,
      }

      const result = await createTransferTransaction(currentBusiness.business_id, payload)
      if (result.duplicate_warning && !force) {
        setPendingData(data)
        setDuplicateWarning(result.duplicate_warning)
        setStep('duplicate')
        return
      }

      showToast('บันทึกรายรับเรียบร้อยแล้ว', { description: formatCurrency(data.amount) })
      navigate('/history')
    } catch (err) {
      setFailReason(err.message)
      setStep('failed')
    }
  }

  if (type === 'cash') {
    return <CashRecordPanel businessId={currentBusiness.business_id} onDone={() => navigate('/history')} showToast={showToast} />
  }

  // transfer flow — สแกนสลิปแล้วบันทึกอัตโนมัติ ไม่ต้องกรอก/ยืนยันข้อมูลด้วยมือ
  return (
    <Card className="mx-auto max-w-md space-y-4 p-5 md:max-w-lg md:p-6">
      {step === 'upload' && (
        <>
          <h2 className="text-lg font-bold text-gray-900">สแกนสลิป</h2>
          <p className="text-sm text-gray-500">
            เลือกรูปสลิป แล้วตรวจสอบข้อมูลก่อนบันทึก
          </p>
          <SlipUploader onSelect={handleFileSelected} />
        </>
      )}

      {(step === 'processing' || step === 'saving') && (
        <div className="flex flex-col items-center justify-center gap-3 py-10 text-gray-500">
          <Loader2 size={32} className="animate-spin text-primary-600" aria-hidden="true" />
          {step === 'saving' ? (
            <p className="text-sm">กำลังบันทึก...</p>
          ) : progress.phase === 'loading' ? (
            <p className="text-sm">กำลังเตรียมระบบอ่านสลิป...</p>
          ) : (
            <p className="text-sm">กำลังอ่านข้อมูลจากสลิป... {Math.round(progress.value * 100)}%</p>
          )}
          <p className="text-center text-xs text-gray-400">
            ประมวลผลในเบราว์เซอร์ของคุณทั้งหมด ไม่มีการส่งรูปไปยังเซิร์ฟเวอร์ภายนอก
          </p>
        </div>
      )}

      {step === 'failed' && (
        <div className="space-y-4">
          {previewUrl && (
            <img
              src={previewUrl}
              alt="สลิปที่เลือก"
              className="max-h-56 w-full rounded-xl border border-gray-100 bg-gray-50 object-contain"
            />
          )}
          <ErrorMessage message={failReason} />
          <Button className="w-full" onClick={resetToUpload}>
            <RefreshCw size={16} aria-hidden="true" />
            ลองใหม่
          </Button>
        </div>
      )}

      {step === 'manual_confirm' && pendingData && (
        <div className="space-y-4">
          {previewUrl && (
            <img
              src={previewUrl}
              alt="สลิปที่เลือก"
              className="max-h-56 w-full rounded-xl border border-gray-100 bg-gray-50 object-contain"
            />
          )}
          <SlipReviewForm initialData={pendingData} onCancel={resetToUpload} onSubmit={(data) => saveTransfer(data, slipFile, false)} />
        </div>
      )}

      {step === 'duplicate' && duplicateWarning && (
        <div className="space-y-4 rounded-2xl border border-warning-100 bg-warning-50 p-4">
          <p className="font-bold text-warning-700">⚠️ อาจเป็นรายการซ้ำ</p>
          <p className="text-sm text-warning-700">พบรายการที่มีข้อมูลใกล้เคียงกัน</p>
          <div className="rounded-xl bg-white p-3 text-sm text-gray-600">
            <p>จำนวนเงิน {formatCurrency(duplicateWarning.amount)}</p>
            <p>วันที่ {duplicateWarning.date}</p>
            <p>ธนาคาร {duplicateWarning.bank}</p>
          </div>
          <p className="text-sm text-warning-700">ต้องการบันทึกต่อหรือไม่?</p>
          <div className="flex gap-3">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => {
                setDuplicateWarning(null)
                setPendingData(null)
                resetToUpload()
              }}
            >
              ยกเลิก
            </Button>
            <Button
              variant="warning"
              className="flex-1"
              onClick={() => {
                setDuplicateWarning(null)
                saveTransfer(pendingData, slipFile, true)
              }}
            >
              บันทึกต่อ
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}

function SlipReviewForm({ initialData, onCancel, onSubmit }) {
  const [data, setData] = useState(initialData)
  const [error, setError] = useState(null)
  const update = (key, value) => setData((previous) => ({ ...previous, [key]: value }))
  const submit = (event) => {
    event.preventDefault()
    const amountError = validateAmount(data.amount)
    if (amountError || !data.date) {
      setError(amountError || 'กรุณาระบุวันที่')
      return
    }
    onSubmit({ ...data, amount: Number(data.amount) })
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <h2 className="text-lg font-bold">ตรวจสอบข้อมูลสลิป</h2>
      <p className="text-sm text-gray-600">กรุณาตรวจสอบยอดเงินเข้ากับ Mobile Banking และแก้ไขข้อมูลให้ถูกต้องก่อนบันทึก ระบบอ่านสลิปไม่ได้ยืนยันว่าเงินเข้าจริง</p>
      {error && <ErrorMessage message={error} />}
      <MoneyInput label="จำนวนเงิน" value={data.amount ?? ''} onChange={(value) => update('amount', value)} />
      <div className="grid grid-cols-2 gap-3">
        <Input label="วันที่" type="date" required value={data.date || ''} onChange={(e) => update('date', e.target.value)} />
        <Input label="เวลา" type="time" value={data.time || ''} onChange={(e) => update('time', e.target.value)} />
      </div>
      <Input label="ธนาคาร" value={data.bank || ''} onChange={(e) => update('bank', e.target.value)} />
      <Input label="ผู้โอน" value={data.payer_name || ''} onChange={(e) => update('payer_name', e.target.value)} />
      <Input label="เลขอ้างอิง" value={data.reference_number || ''} onChange={(e) => update('reference_number', e.target.value)} />
      <Input label="รายละเอียด" value={data.description || ''} onChange={(e) => update('description', e.target.value)} />
      <div className="flex gap-3"><Button type="button" variant="secondary" className="flex-1" onClick={onCancel}>ยกเลิก</Button><Button type="submit" className="flex-1">ยืนยันและบันทึก</Button></div>
    </form>
  )
}

// แยกเป็น top-level component (ไม่ประกาศซ้อนใน RecordRevenue) เพื่อไม่ให้ identity
// เปลี่ยนทุก render ซึ่งจะทำให้ input เสีย focus ทุกครั้งที่พิมพ์
function CashRecordPanel({ businessId, onDone, showToast }) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const submitCash = async (formData) => {
    setSubmitting(true)
    setError(null)
    try {
      await createCashTransaction(businessId, formData)
      showToast('บันทึกรายรับเรียบร้อยแล้ว', { description: formatCurrency(formData.amount) })
      onDone()
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <Card className="mx-auto max-w-md space-y-4 p-5 md:max-w-lg md:p-6">
      <h2 className="text-lg font-bold text-gray-900">บันทึกเงินสด</h2>
      {error && <ErrorMessage message={error} />}
      <CashForm onSubmit={submitCash} submitting={submitting} />
    </Card>
  )
}
