/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Noto Sans Thai"', '"Noto Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Design tokens — โทนสีสำหรับผู้ใช้วัยทำงาน เน้นความน่าเชื่อถือด้านการเงิน ไม่ฉูดฉาด
        // primary = สีสำหรับ action (ปุ่ม, ลิงก์, active nav) ส่วน success = สีสำหรับเงิน/สำเร็จ
        // (แยกความหมายชัดเจนตาม Modern FinTech design direction — ก่อนหน้านี้ primary เคยเป็นสีเขียว
        // ตัวเดียวกันทั้งสองความหมาย)
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb', // สีหลักของระบบ (ปุ่ม, ลิงก์, องค์ประกอบสำคัญ)
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
        success: {
          // สเกลเขียวเต็ม 9 ขั้นเดิมของ primary (ก่อนสลับเป็น blue) — เหมาะกับ "เงินเข้า/สำเร็จ" อยู่แล้ว
          50: '#eefbf4',
          100: '#d6f5e3',
          200: '#aeebc9',
          300: '#7adaab',
          400: '#46c088',
          500: '#22a06d',
          600: '#15805a',
          700: '#116649',
          800: '#12513c',
          900: '#0f4232',
        },
        warning: {
          50: '#fffbeb',
          100: '#fef3c7',
          600: '#d97706',
          700: '#b45309',
        },
        danger: {
          50: '#fef2f2',
          100: '#fee2e2',
          600: '#dc2626',
          700: '#b91c1c',
        },
        surface: '#ffffff',
        canvas: '#f7f8f7',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(0 0 0 / 0.04), 0 1px 3px 0 rgb(0 0 0 / 0.06)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.125rem',
      },
    },
  },
  plugins: [],
}
