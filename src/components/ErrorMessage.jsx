import Button from './ui/Button'

export default function ErrorMessage({ message, onRetry }) {
  if (!message) return null
  return (
    <div className="rounded-2xl border border-danger-100 bg-danger-50 p-4" role="alert">
      <p className="text-sm font-medium text-danger-700">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="md" onClick={onRetry} className="mt-3">
          ลองใหม่
        </Button>
      )}
    </div>
  )
}
