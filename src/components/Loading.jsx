export default function Loading({ text = 'กำลังโหลดข้อมูล...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-gray-500" role="status">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-100 border-t-primary-600" />
      <p className="text-sm">{text}</p>
    </div>
  )
}
