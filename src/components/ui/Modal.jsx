import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

export default function Modal({ open, onClose, title, children, footer }) {
  const dialogRef = useRef(null)
  // เก็บ onClose ล่าสุดไว้ใน ref แทนการใส่ใน dependency array ของ effect
  // เพราะ onClose ที่ผู้เรียกส่งมามักเป็น inline function ที่สร้างใหม่ทุก render
  // (เช่นทุกครั้งที่ผู้ใช้พิมพ์ใน input แล้ว state เปลี่ยน) ถ้าใส่ onClose ใน deps
  // effect จะ re-run ทุก keystroke และ focus() จะแย่ง focus กลับจาก input ไปที่ตัว dialog
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  // โฟกัสเข้า dialog เมื่อเปิดครั้งแรกเท่านั้น (ไม่ผูกกับ onClose) และไม่แย่ง focus
  // ถ้ามี element ภายใน (เช่น input ที่มี autoFocus) ได้รับ focus ไปแล้ว
  useEffect(() => {
    if (!open) return
    if (!dialogRef.current?.contains(document.activeElement)) {
      dialogRef.current?.focus()
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div
        className="absolute inset-0 bg-gray-900/40 animate-toast-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
        tabIndex={-1}
        className="relative z-10 max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-surface p-5 shadow-card animate-toast-in focus:outline-none sm:rounded-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          {title && (
            <h2 id="modal-title" className="text-lg font-bold text-gray-900">
              {title}
            </h2>
          )}
          <button
            onClick={onClose}
            aria-label="ปิด"
            className="ml-auto rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
          >
            <X size={18} />
          </button>
        </div>
        {children}
        {footer && <div className="mt-5 flex gap-3">{footer}</div>}
      </div>
    </div>
  )
}
