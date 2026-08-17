import { useApp } from '../context/AppContext'
import Select from './ui/Select'

export default function BusinessSelector({ compact = false }) {
  const { activeBusinesses, currentBusinessId, setCurrentBusinessId } = useApp()

  if (activeBusinesses.length === 0) return null

  return (
    <Select
      label={compact ? undefined : 'ธุรกิจปัจจุบัน'}
      aria-label="เลือกธุรกิจปัจจุบัน"
      value={currentBusinessId || ''}
      onChange={(e) => setCurrentBusinessId(e.target.value)}
      className={compact ? 'font-semibold' : 'text-lg font-bold'}
    >
      {activeBusinesses.map((b) => (
        <option key={b.business_id} value={b.business_id}>
          {b.business_name}
        </option>
      ))}
    </Select>
  )
}
