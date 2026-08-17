import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// เปลี่ยนชื่อ Repository ได้ที่จุดเดียวตรงนี้ (ต้องตรงกับชื่อ GitHub Repository)
const REPO_NAME = 'revenue-system'

export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH || `/${REPO_NAME}/`,
})
