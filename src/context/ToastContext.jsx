import { createContext, useCallback, useContext, useRef, useState } from 'react'

const ToastContext = createContext(null)

const TONE_ICON = { success: '✓', error: '⚠️', info: 'ℹ️' }
const TONE_CLASS = {
  success: 'bg-gray-900 text-white',
  error: 'bg-danger-600 text-white',
  info: 'bg-gray-900 text-white',
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const idRef = useRef(0)

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback(
    (message, options = {}) => {
      const id = ++idRef.current
      const tone = options.tone || 'success'
      setToasts((list) => [...list, { id, message, tone, description: options.description }])
      setTimeout(() => dismiss(id), options.duration || 3000)
    },
    [dismiss],
  )

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex max-w-sm items-start gap-2 rounded-xl px-4 py-3 text-sm shadow-lg animate-toast-in ${TONE_CLASS[t.tone]}`}
          >
            <span aria-hidden="true">{TONE_ICON[t.tone]}</span>
            <div>
              <p className="font-medium">{t.message}</p>
              {t.description && <p className="mt-0.5 opacity-80">{t.description}</p>}
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast ต้องถูกใช้ภายใน ToastProvider')
  return ctx
}
