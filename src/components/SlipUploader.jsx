import { useRef, useState } from 'react'
import { Camera } from 'lucide-react'

const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']

export default function SlipUploader({ onSelect }) {
  const inputRef = useRef(null)
  const [dragOver, setDragOver] = useState(false)
  const [error, setError] = useState(null)

  const handleFile = (file) => {
    if (!file) return
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('รองรับเฉพาะไฟล์รูปภาพ JPG, JPEG, PNG, WebP เท่านั้น')
      return
    }
    setError(null)
    onSelect(file)
  }

  return (
    <div>
      <button
        type="button"
        aria-label="เลือกรูปสลิปหรือลากรูปมาวาง"
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          handleFile(e.dataTransfer.files?.[0])
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-10 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 ${
          dragOver ? 'border-primary-500 bg-primary-50' : 'border-gray-300 bg-surface'
        }`}
      >
        <span
          className={`flex h-12 w-12 items-center justify-center rounded-full ${
            dragOver ? 'bg-primary-100 text-primary-600' : 'bg-gray-100 text-gray-400'
          }`}
          aria-hidden="true"
        >
          <Camera size={22} />
        </span>
        <p className="font-medium text-gray-700">เลือกรูปสลิป</p>
        <p className="text-sm text-gray-400">หรือลากรูปมาวางที่นี่</p>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(',')}
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </button>
      {error && (
        <p className="mt-2 text-sm text-danger-600" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
