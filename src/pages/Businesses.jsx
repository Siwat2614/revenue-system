import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MoreVertical, Store } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useToast } from '../context/ToastContext'
import ErrorMessage from '../components/ErrorMessage'
import PageHeader from '../components/ui/PageHeader'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Card from '../components/ui/Card'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import EmptyState from '../components/ui/EmptyState'
import { SkeletonCard } from '../components/ui/Skeleton'
import CreateBusinessModal from '../components/CreateBusinessModal'
import { deleteBusiness, updateBusiness } from '../services/businessService'
import { getMonthlySummary } from '../services/transactionService'
import { validateBusinessName } from '../utils/validation'
import { formatCurrency } from '../utils/format'

export default function Businesses() {
  const { businesses, loadingBusinesses, businessError, refreshBusinesses, currentBusinessId, setCurrentBusinessId } =
    useApp()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [revenueByBusiness, setRevenueByBusiness] = useState({})
  const [loadingRevenue, setLoadingRevenue] = useState(false)
  const [openMenuId, setOpenMenuId] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [editError, setEditError] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)

  const activeBusinesses = businesses.filter((b) => b.status === 'active')
  const activeBusinessIdsKey = activeBusinesses.map((b) => b.business_id).join(',')

  useEffect(() => {
    if (activeBusinesses.length === 0) return
    setLoadingRevenue(true)
    const now = new Date()
    Promise.all(
      activeBusinesses.map((b) =>
        getMonthlySummary(b.business_id, now.getFullYear(), now.getMonth() + 1)
          .then((s) => [b.business_id, s.current_revenue])
          .catch(() => [b.business_id, null]),
      ),
    )
      .then((entries) => setRevenueByBusiness(Object.fromEntries(entries)))
      .finally(() => setLoadingRevenue(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBusinessIdsKey])

  const handleEnter = (businessId) => {
    setCurrentBusinessId(businessId)
    navigate('/')
  }

  const startEdit = (business) => {
    setOpenMenuId(null)
    setEditingId(business.business_id)
    setEditName(business.business_name)
    setEditError(null)
  }

  const saveEdit = async (business) => {
    const err = validateBusinessName(
      editName,
      businesses.filter((b) => b.business_id !== business.business_id).map((b) => b.business_name),
    )
    if (err) {
      setEditError(err)
      return
    }
    setBusyId(business.business_id)
    setEditError(null)
    try {
      await updateBusiness(business.business_id, editName.trim())
      setEditingId(null)
      await refreshBusinesses()
      showToast('บันทึกชื่อธุรกิจเรียบร้อยแล้ว')
    } catch (e) {
      setEditError(e.message)
    } finally {
      setBusyId(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteBusiness(deleteTarget.business_id)

      if (deleteTarget.business_id === currentBusinessId) {
        const remaining = activeBusinesses.filter((b) => b.business_id !== deleteTarget.business_id)
        setCurrentBusinessId(remaining.length > 0 ? remaining[0].business_id : null)
      }

      await refreshBusinesses()
      showToast('ลบธุรกิจเรียบร้อยแล้ว')
      setDeleteTarget(null)
    } catch (err) {
      console.log('[DELETE BUSINESS] error:', err)
      // แสดงข้อความจริงจาก Backend (err.message) เสมอ ห้ามเขียนทับด้วยข้อความ generic
      showToast(err.message || 'ไม่สามารถลบธุรกิจได้ กรุณาลองใหม่อีกครั้ง', { tone: 'error' })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="ธุรกิจของฉัน"
        action={<Button onClick={() => setShowCreateModal(true)}>+ เพิ่มธุรกิจ</Button>}
      />

      {loadingBusinesses && (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      )}
      {businessError && <ErrorMessage message={businessError} onRetry={refreshBusinesses} />}

      {!loadingBusinesses && activeBusinesses.length === 0 && !businessError && (
        <EmptyState
          icon={<Store size={32} className="text-gray-300" />}
          title="ยังไม่มีธุรกิจ"
          description="เพิ่มธุรกิจแรกเพื่อเริ่มบันทึกรายรับ"
          action={<Button onClick={() => setShowCreateModal(true)}>+ เพิ่มธุรกิจ</Button>}
        />
      )}

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {activeBusinesses.map((b) => (
          <Card key={b.business_id} className="p-4">
            {editingId === b.business_id ? (
              <div className="space-y-3">
                <Input
                  label="ชื่อธุรกิจ"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  error={editError}
                  autoFocus
                />
                <div className="flex gap-2">
                  <Button variant="secondary" className="flex-1" onClick={() => setEditingId(null)}>
                    ยกเลิก
                  </Button>
                  <Button className="flex-1" onClick={() => saveEdit(b)} disabled={busyId === b.business_id}>
                    บันทึก
                  </Button>
                </div>
              </div>
            ) : (
              <div className="relative">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-gray-900">{b.business_name}</p>
                    <p className="mt-0.5 text-xs text-gray-400">รายรับเดือนนี้</p>
                    <p className="text-lg font-bold text-success-700">
                      {loadingRevenue && revenueByBusiness[b.business_id] === undefined
                        ? '...'
                        : formatCurrency(revenueByBusiness[b.business_id] || 0)}
                    </p>
                  </div>

                  <button
                    onClick={() => setOpenMenuId(openMenuId === b.business_id ? null : b.business_id)}
                    aria-label="เมนูเพิ่มเติม"
                    aria-haspopup="menu"
                    aria-expanded={openMenuId === b.business_id}
                    className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
                  >
                    <MoreVertical size={18} aria-hidden="true" />
                  </button>

                  {openMenuId === b.business_id && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setOpenMenuId(null)} aria-hidden="true" />
                      <div
                        role="menu"
                        className="absolute right-0 top-9 z-20 w-40 overflow-hidden rounded-xl border border-gray-100 bg-surface shadow-card"
                      >
                        <button
                          role="menuitem"
                          onClick={() => startEdit(b)}
                          className="block w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50"
                        >
                          เปลี่ยนชื่อ
                        </button>
                        <button
                          role="menuitem"
                          onClick={() => {
                            setOpenMenuId(null)
                            setDeleteTarget(b)
                          }}
                          className="block w-full px-4 py-2.5 text-left text-sm text-danger-600 hover:bg-danger-50"
                        >
                          ลบธุรกิจ
                        </button>
                      </div>
                    </>
                  )}
                </div>

                <Button className="mt-3 w-full" variant="secondary" onClick={() => handleEnter(b.business_id)}>
                  เข้าใช้งาน
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>

      <CreateBusinessModal open={showCreateModal} onClose={() => setShowCreateModal(false)} />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="⚠️ ลบธุรกิจ"
        danger
        loading={deleting}
        confirmLabel="ลบธุรกิจ"
        description={
          <div className="space-y-2">
            <p>
              คุณกำลังจะลบ <span className="font-semibold text-gray-900">{deleteTarget?.business_name}</span>
            </p>
            <p>ข้อมูลรายรับทั้งหมดของธุรกิจนี้และ Sheet ของธุรกิจนี้จะถูกลบถาวร</p>
            <p className="font-medium text-danger-600">การดำเนินการนี้ไม่สามารถย้อนกลับได้</p>
          </div>
        }
      />
    </div>
  )
}
