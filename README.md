# ระบบบันทึกรายรับหลายธุรกิจ (Revenue Recording System)

ระบบบันทึกรายรับสำหรับใช้งานภายใน รองรับหลายธุรกิจ บันทึกรายรับจากการโอนเงิน (อ่านสลิปด้วย OCR) และเงินสด แยกข้อมูลแต่ละธุรกิจอย่างชัดเจนด้วย Google Sheets

> ระบบนี้เป็น **ระบบรายรับเท่านั้น** ไม่มีฟังก์ชันรายจ่ายใด ๆ

> **ระบบนี้ออกแบบให้ไม่มีค่าใช้จ่ายสำหรับบริการภายนอกที่จำเป็นต่อการทำงาน** — ไม่ต้องใช้ Google Cloud Billing, ไม่ต้องใช้ OCR API แบบเสียเงิน, ไม่ต้องใช้ Server/Hosting/Database ที่มีค่าใช้จ่าย

## 1. ระบบคืออะไร

ระบบนี้ออกแบบไว้สำหรับ **ผู้ใช้คนเดียว** เปิดเว็บแล้วเข้า Dashboard ทันที ไม่มีหน้า Login หรือเลือกผู้ใช้ ผู้ใช้สามารถ:
- เพิ่ม/แก้ไข/ลบธุรกิจได้ไม่จำกัดจำนวน
- บันทึกรายรับจากการโอนเงิน โดยอัปโหลดสลิป ให้ OCR อ่านข้อมูล แล้วตรวจสอบ/แก้ไขก่อนยืนยัน
- บันทึกรายรับเงินสดด้วยการกรอกจำนวนเงิน
- ดู Dashboard (พร้อมเปรียบเทียบรายรับเดือนนี้กับเดือนก่อน), ประวัติรายการ, สรุปรายรับรายเดือน แยกตามธุรกิจ

## 2. Architecture

```text
React + Vite
      ↓
GitHub Pages (HTTPS, ฟรี)
      ↓
Tesseract.js (OCR ทำงานในเบราว์เซอร์ของผู้ใช้เอง, ฟรี, ไม่ต้องใช้ API Key)
      ↓
Google Apps Script Web App (Backend/API, ฟรี)
      ↓
Google Sheets (Database, ฟรี)
```

- **React** ทำหน้าที่ Frontend เท่านั้น ไม่มี Secret ใด ๆ อยู่ในโค้ด
- **Tesseract.js** ทำ OCR ทั้งหมดในเบราว์เซอร์ของผู้ใช้ ไม่มีการส่งรูปสลิปไปยังบริการ OCR ภายนอกใด ๆ
- **Google Apps Script** เป็น Backend/API เพียงจุดเดียวที่เขียนข้อมูลลง Sheet ได้ และเป็นผู้ตัดสินใจว่าจะเขียนลง Sheet ธุรกิจไหนจาก `business_id` — ไม่ทำ OCR อีกต่อไป มีหน้าที่จัดการธุรกิจ, บันทึก/อ่าน Transaction, คำนวณ Dashboard, และเก็บรูปสลิป (ทางเลือก) เท่านั้น
- **Google Sheets** เป็นฐานข้อมูล 1 Spreadsheet และแยก Sheet/Tab ต่อธุรกิจ

## 3. Technology Stack

| ส่วน | เทคโนโลยี | ค่าใช้จ่าย |
|---|---|---|
| Frontend | React 18 + Vite + JavaScript (ไม่ใช้ TypeScript) + Tailwind CSS | ฟรี |
| Routing | react-router-dom (HashRouter เพื่อรองรับ GitHub Pages โดยไม่ต้องตั้งค่าเซิร์ฟเวอร์เพิ่ม) | ฟรี |
| OCR | Tesseract.js (ทำงานในเบราว์เซอร์ผู้ใช้ทั้งหมด รองรับภาษาไทย+อังกฤษ) | ฟรี ไม่ต้องใช้ API Key |
| Backend | Google Apps Script (Web App) | ฟรี (อยู่ในสิทธิ์บัญชี Google ปกติ) |
| Database | Google Sheets | ฟรี |
| Slip Storage | Google Drive ของผู้ใช้เอง (ทางเลือก) | ฟรี |
| Deploy Frontend | GitHub Pages ผ่าน GitHub Actions | ฟรี |

**ไม่มีบริการภายนอกใดในระบบนี้ที่จำเป็นต้องเสียเงิน** ไม่ต้องเปิด Google Cloud Billing, ไม่ต้องมี OCR API Key, ไม่ต้องมี Server แยก, ไม่ต้องมี Domain ของตัวเอง

## 4. Folder Structure

```text
revenue-system/
├── src/
│   ├── components/
│   │   ├── ui/           Design system: Button, Card, Input, Select, Modal,
│   │   │                 ConfirmDialog, Toast (ใน context), Badge, Skeleton,
│   │   │                 EmptyState, PageHeader, MoneyInput
│   │   └── ...            BusinessSelector, RevenueCard, TransactionCard,
│   │                       CashForm, OcrResultForm, SlipUploader, Layout ฯลฯ
│   ├── pages/            หน้าเว็บ: Dashboard, Businesses, RecordRevenue,
│   │                       TransactionHistory, TransactionDetail, MonthlySummary
│   ├── services/         เรียก API / OCR / Business / Transaction
│   ├── context/          AppContext (ธุรกิจปัจจุบัน), ToastContext
│   ├── utils/            format, validation, constants (CREATED_BY)
│   ├── App.jsx, main.jsx, index.css
├── google-apps-script/  โค้ด Backend (คัดลอกไปวางใน Apps Script Editor)
│   ├── Code.gs           entry point (doGet/doPost + router)
│   ├── Config.gs         อ่านค่า Script Properties
│   ├── BusinessService.gs
│   ├── TransactionService.gs
│   ├── SheetsService.gs
│   ├── SlipStorageService.gs  เก็บรูปสลิปไปยัง Google Drive (ทางเลือก, ไม่ทำ OCR)
│   ├── Utils.gs
│   └── appsscript.json   manifest
├── .github/workflows/deploy.yml   GitHub Actions deploy ไป GitHub Pages
├── .env.example
└── SETUP.md              คู่มือติดตั้งแบบละเอียดทีละขั้นตอน
```

## 5–13. วิธีติดตั้ง / สร้าง Spreadsheet / ตั้งค่า Apps Script / Deploy

ดูขั้นตอนละเอียดพร้อมคำสั่งที่ copy-paste ได้ทั้งหมดใน **[SETUP.md](SETUP.md)**

สรุปสั้น ๆ:

```bash
npm install
cp .env.example .env      # แล้วใส่ VITE_API_URL ที่ได้จากการ Deploy Apps Script
npm run dev                # ทดสอบ Local
npm run build               # Build ก่อน Deploy จริง
```

## 14. วิธีตั้ง OCR

**ไม่ต้องตั้งค่าอะไรเพิ่มเติม** — OCR ทำงานด้วย [Tesseract.js](https://github.com/naptha/tesseract.js) ในเบราว์เซอร์ของผู้ใช้โดยตรง ไม่ต้องสมัครบริการ ไม่ต้องมี API Key และไม่มีค่าใช้จ่าย

รายละเอียดการทำงาน:

1. ผู้ใช้เลือกรูปสลิป → Tesseract.js โหลดโมเดลภาษาไทย+อังกฤษ (`tha+eng`) ครั้งแรกจาก CDN สาธารณะแบบฟรี แล้วแคชไว้ในเบราว์เซอร์ ครั้งต่อไปจะเร็วขึ้นเพราะไม่ต้องโหลดซ้ำ
2. รูปภาพถูกประมวลผล **ในเครื่องผู้ใช้เท่านั้น** ไม่มีการส่งไฟล์รูปไปที่เซิร์ฟเวอร์ใด ๆ เพื่อทำ OCR
3. ข้อความที่อ่านได้จะถูกแกะด้วย regex parser (`src/services/ocrService.js`) เพื่อดึง จำนวนเงิน/วันที่/เวลา/ธนาคาร/ผู้โอน/เลขอ้างอิง — ถ้าหาไม่พบจะเป็นค่าว่างเสมอ ไม่มีการเดาข้อมูล
4. ผู้ใช้ตรวจสอบและแก้ไขข้อมูลในฟอร์มยืนยันก่อนบันทึกทุกครั้ง
5. ถ้า OCR อ่านไม่ได้เลย ระบบจะแจ้ง "ไม่สามารถอ่านข้อมูลจากสลิปได้ กรุณากรอกข้อมูลด้วยตนเอง" และเปิดให้กรอกข้อมูลเองในฟอร์มเดียวกัน

**ข้อจำกัดของ Tesseract.js**: ความแม่นยำขึ้นอยู่กับคุณภาพรูป, รูปแบบสลิปของแต่ละธนาคาร, ความคมชัดของตัวอักษรไทย, ความละเอียดของรูป และแสง/การครอปภาพ — ผลลัพธ์ **ไม่แม่นยำ 100%** จึงต้องมีขั้นตอนตรวจสอบ/แก้ไขโดยผู้ใช้เสมอ และห้ามบันทึกอัตโนมัติโดยไม่ผ่านการยืนยัน

## 15. วิธีใช้งาน

1. เปิดเว็บ → เข้า Dashboard ทันที (ไม่มีหน้า Login)
2. เลือก/เพิ่มธุรกิจที่ต้องการทำงานด้วยจาก Business Selector ด้านบน
3. กด "สแกนสลิป" เพื่ออัปโหลดสลิป → ตรวจสอบข้อมูล → ยืนยัน
   หรือกด "เงินสด" → กรอกจำนวนเงิน → บันทึก
4. ดู Dashboard (พร้อม % เทียบเดือนก่อน), ประวัติ, สรุปรายเดือน ได้ทุกเมื่อ — ข้อมูลทั้งหมดแยกตามธุรกิจที่เลือกอยู่
5. จัดการธุรกิจ (เปลี่ยนชื่อ/ลบ) ได้จากหน้า "ธุรกิจ" ผ่านเมนู ⋮ ของแต่ละธุรกิจ

## 16. ข้อจำกัด

- ระบบออกแบบมาสำหรับ **ผู้ใช้คนเดียว** ไม่มีระบบ Login/Role ใด ๆ — Transaction ทุกรายการบันทึก `created_by = OWNER` โดยอัตโนมัติ โครงสร้าง Backend ยังรองรับการเพิ่ม Authentication จริงในอนาคตได้หากต้องการ
- OCR อาจอ่านข้อมูลผิดพลาดตามคุณภาพรูปสลิป ผู้ใช้ต้องตรวจสอบและแก้ไขก่อนยืนยันเสมอ
- การลบธุรกิจเป็นการลบถาวร ลบ Sheet และข้อมูลรายรับของธุรกิจนั้นทั้งหมด ย้อนกลับไม่ได้
- Google Sheets มีข้อจำกัดด้านจำนวนแถว/ประสิทธิภาพเมื่อข้อมูลมีปริมาณมากมาก ๆ ในระยะยาว

## 17. Security & Privacy

- ระบบนี้ไม่มี Secret หรือ API Key ใด ๆ ที่ต้องเก็บเลย เพราะไม่ได้ใช้บริการ OCR ภายนอกที่ต้องยืนยันตัวตน
- รูปสลิปถูกประมวลผล OCR ในเบราว์เซอร์ของผู้ใช้เท่านั้น ไม่มีการส่งรูปไปยังบริการภายนอกเพื่ออ่านข้อมูล (privacy by design)
- Frontend ไม่สามารถกำหนด Spreadsheet ID หรือ Sheet name เพื่อเขียนข้อมูลได้ — Backend เป็นผู้ค้นหา Sheet จาก `business_id` เสมอ
- `.env` อยู่ใน `.gitignore`
- Error ที่ส่งกลับ Frontend เป็นข้อความภาษาไทยที่เข้าใจง่าย ไม่มี Stack Trace ดิบ
- การอัปโหลดรูปสลิปไปเก็บที่ Google Drive เป็นทางเลือก และใช้ Google Drive ของผู้ใช้เองผ่าน Apps Script เท่านั้น ไม่ใช่ Cloud Storage แบบเสียเงิน
