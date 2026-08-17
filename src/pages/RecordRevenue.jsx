import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useToast } from '../context/ToastContext'
import SlipUploader from '../components/SlipUploader'
import OcrResultForm from '../components/OcrResultForm'
import CashForm from '../components/CashForm'
import ErrorMessage from '../components/ErrorMessage'
import Button from '../components/ui/Button'
import { extractSlipData } from '../services/ocrService'
import { uploadSlipImage } from '../services/slipStorageService'
import { createCashTransaction, createTransferTransaction } from '../services/transactionService'
import { formatCurrency } from '../utils/format'

const EMPTY_OCR_DATA = {
  amount: null,
  date: null,
  time: null,
  bank: null,
  payer_name: null,
  reference_number: null,
}

export default function RecordRevenue() {
  const { type } = useParams() // 'cash' | 'transfer'
  const { currentBusiness } = useApp()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [step, setStep] = useState('upload') // upload -> processing -> confirm
  const [ocrData, setOcrData] = useState(null)
  const [ocrFailed, setOcrFailed] = useState(false)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [progress, setProgress] = useState({ phase: 'loading', value: 0 })
  const [slipFile, setSlipFile] = useState(null)
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [duplicateWarning, setDuplicateWarning] = useState(null)
  const [pendingPayload, setPendingPayload] = useState(null)

  if (!currentBusiness) {
    return <ErrorMessage message="กรุณาเลือกธุรกิจก่อนบันทึกรายรับ" />
  }

  const handleFileSelected = async (file) => {
    setError(null)
    setOcrFailed(false)
    setSlipFile(file)
    setPreviewUrl(URL.createObjectURL(file))
    setStep('processing')
    setProgress({ phase: 'loading', value: 0 })

    try {
      const extracted = await extractSlipData(file, (value, phase) => {
        setProgress({ phase, value })
      })
      setOcrData(extracted)
      setStep('confirm')
    } catch (err) {
      setOcrData(EMPTY_OCR_DATA)
      setOcrFailed(true)
      setError(err.message)
      setStep('confirm')
    }
  }

  const submitTransfer = async (formData, force = false) => {
    setSubmitting(true)
    setError(null)
    try {
      // อัปโหลดรูปสลิปไป Google Drive เป็นทางเลือก (ไม่เกี่ยวกับ OCR) — ถ้าล้มเหลวไม่กระทบการบันทึกรายการ
      let slipUrl = ''
      if (slipFile) {
        try {
          slipUrl = await uploadSlipImage(currentBusiness.business_id, slipFile)
        } catch {
          slipUrl = ''
        }
      }

      const payload = { ...formData, slip_url: slipUrl, force_duplicate: force }
      const result = await createTransferTransaction(currentBusiness.business_id, payload)
      if (result.duplicate_warning && !force) {
        setDuplicateWarning(result.duplicate_warning)
        setPendingPayload(formData)
        setSubmitting(false)
        return
      }
      showToast('บันทึกรายรับเรียบร้อย', { description: formatCurrency(formData.amount) })
      navigate('/history')
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  const submitCash = async (formData) => {
    setSubmitting(true)
    setError(null)
    try {
      await createCashTransaction(currentBusiness.business_id, formData)
      showToast('บันทึกรายรับเรียบร้อย', { description: formatCurrency(formData.amount) })
      navigate('/history')
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  if (type === 'cash') {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <h2 className="text-lg font-bold text-gray-900">บันทึกเงินสด</h2>
        {error && <ErrorMessage message={error} />}
        <CashForm onSubmit={submitCash} submitting={submitting} />
      </div>
    )
  }

  // transfer flow
  return (
    <div className="mx-auto max-w-md space-y-4">
      {step === 'upload' && (
        <>
          {error && <ErrorMessage message={error} />}
          <h2 className="text-lg font-bold text-gray-900">บันทึกรายรับจากการโอน</h2>
          <SlipUploader onSelect={handleFileSelected} />
        </>
      )}

      {step === 'processing' && (
        <div className="flex flex-col items-center justify-center gap-3 py-10 text-gray-500">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-100 border-t-primary-600" />
          {progress.phase === 'loading' ? (
            <p className="text-sm">กำลังเตรียมระบบอ่านสลิป...</p>
          ) : (
            <p className="text-sm">กำลังอ่านข้อมูลจากสลิป... {Math.round(progress.value * 100)}%</p>
          )}
          <p className="text-center text-xs text-gray-400">
            ประมวลผลในเบราว์เซอร์ของคุณทั้งหมด ไม่มีการส่งรูปไปยังเซิร์ฟเวอร์ภายนอก
          </p>
        </div>
      )}

      {step === 'confirm' && ocrData && !duplicateWarning && (
        <>
          {ocrFailed && (
            <div className="rounded-2xl border border-warning-100 bg-warning-50 p-4 text-sm text-warning-700">
              ไม่สามารถอ่านข้อมูลจากสลิปได้
              <br />
              กรุณาตรวจสอบและกรอกข้อมูลด้วยตนเอง
            </div>
          )}
          <OcrResultForm
            initialData={ocrData}
            previewUrl={previewUrl}
            submitting={submitting}
            onCancel={() => {
              setStep('upload')
              setOcrData(null)
              setOcrFailed(false)
              setError(null)
            }}
            onConfirm={(formData) => submitTransfer(formData, false)}
          />
        </>
      )}

      {duplicateWarning && (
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
                setPendingPayload(null)
              }}
            >
              ยกเลิก
            </Button>
            <Button
              variant="warning"
              className="flex-1"
              onClick={() => {
                setDuplicateWarning(null)
                submitTransfer(pendingPayload, true)
              }}
            >
              บันทึกต่อ
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
