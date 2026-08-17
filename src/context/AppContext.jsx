import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { getBusinesses } from '../services/businessService'

const AppContext = createContext(null)

const CURRENT_BUSINESS_KEY = 'revenue_system_current_business'

export function AppProvider({ children }) {
  const [businesses, setBusinesses] = useState([])
  const [currentBusinessId, setCurrentBusinessId] = useState(
    () => localStorage.getItem(CURRENT_BUSINESS_KEY) || null,
  )
  const [loadingBusinesses, setLoadingBusinesses] = useState(true)
  const [businessError, setBusinessError] = useState(null)

  // ป้องกัน race condition: ถ้ามีการเรียก refreshBusinesses ซ้อนกัน (เช่นสร้างธุรกิจ
  // ต่อเนื่องเร็ว ๆ) request เก่าที่ตอบกลับมาช้ากว่าจะไม่ overwrite state ที่ใหม่กว่า
  const requestIdRef = useRef(0)

  const refreshBusinesses = useCallback(async () => {
    const requestId = ++requestIdRef.current
    setLoadingBusinesses(true)
    setBusinessError(null)
    try {
      const data = await getBusinesses()
      if (requestId !== requestIdRef.current) return // มี request ใหม่กว่าเกิดขึ้นแล้ว ทิ้งผลลัพธ์นี้
      setBusinesses(data)
      setCurrentBusinessId((prev) => {
        const active = data.filter((b) => b.status === 'active')
        if (prev && active.some((b) => b.business_id === prev)) return prev
        return active.length > 0 ? active[0].business_id : null
      })
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setBusinessError(err.message)
    } finally {
      if (requestId === requestIdRef.current) setLoadingBusinesses(false)
    }
  }, [])

  useEffect(() => {
    refreshBusinesses()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (currentBusinessId) {
      localStorage.setItem(CURRENT_BUSINESS_KEY, currentBusinessId)
    }
  }, [currentBusinessId])

  const currentBusiness = businesses.find((b) => b.business_id === currentBusinessId) || null
  const activeBusinesses = businesses.filter((b) => b.status === 'active')

  const value = {
    businesses,
    activeBusinesses,
    loadingBusinesses,
    businessError,
    refreshBusinesses,
    currentBusinessId,
    setCurrentBusinessId,
    currentBusiness,
    hasNoBusiness: !loadingBusinesses && !businessError && activeBusinesses.length === 0,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp ต้องถูกใช้ภายใน AppProvider')
  return ctx
}
