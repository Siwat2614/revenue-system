import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { useToast } from '../context/ToastContext'
import { createBusiness } from '../services/businessService'
import { validateBusinessName } from '../utils/validation'
import Modal from './ui/Modal'
import Input from './ui/Input'
import Button from './ui/Button'

export default function CreateBusinessModal({ open, onClose, onCreated }) {
  const { businesses, refreshBusinesses, setCurrentBusinessId } = useApp()
  const { showToast } = useToast()
  const [name, setName] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const handleClose = () => {
    setName('')
    setError(null)
    onClose()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const err = validateBusinessName(
      name,
      businesses.map((b) => b.business_name),
    )
    if (err) {
      setError(err)
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const business = await createBusiness(name.trim())
      await refreshBusinesses()
      setCurrentBusinessId(business.business_id)
      showToast('สร้างธุรกิจเรียบร้อยแล้ว')
      setName('')
      onCreated?.(business)
      onClose()
    } catch (e2) {
      setError(e2.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal open={open} onClose={handleClose} title="เพิ่มธุรกิจ">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="ชื่อธุรกิจ"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="เช่น ร้านกาแฟ ABC"
          error={error}
          autoFocus
        />
        <div className="flex gap-3">
          <Button type="button" variant="secondary" className="flex-1" onClick={handleClose} disabled={submitting}>
            ยกเลิก
          </Button>
          <Button type="submit" className="flex-1" disabled={submitting}>
            {submitting ? 'กำลังสร้างธุรกิจ...' : 'สร้างธุรกิจ'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
