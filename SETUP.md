# SETUP.md — คู่มือติดตั้งตั้งแต่ 0

ทำตามลำดับขั้นตอนด้านล่างทีละข้อ คำสั่งทุกอันสามารถ copy/paste ได้เลย

> **ระบบนี้ไม่มีค่าใช้จ่ายสำหรับบริการภายนอกที่จำเป็นต่อการทำงาน** ทุกขั้นตอนด้านล่างใช้บัญชี Google ปกติ (ฟรี) และ GitHub (ฟรี) เท่านั้น ไม่ต้องเปิด Google Cloud Billing และไม่ต้องสมัครบริการ OCR ใด ๆ

## 1. ติดตั้ง Node.js

ดาวน์โหลดและติดตั้ง Node.js เวอร์ชัน 18 ขึ้นไปจาก https://nodejs.org

ตรวจสอบว่าติดตั้งสำเร็จ:

```bash
node -v
npm -v
```

## 2. ติดตั้ง Git

ดาวน์โหลดจาก https://git-scm.com

```bash
git --version
```

## 3. สร้าง GitHub Repository

1. เข้า https://github.com/new
2. ตั้งชื่อ Repository ว่า `revenue-system` (ถ้าใช้ชื่ออื่น ต้องแก้ `REPO_NAME` ใน `vite.config.js`)
3. สร้างเป็น Public หรือ Private ก็ได้ (GitHub Pages ใช้ได้ทั้งสองแบบถ้ามีสิทธิ์)

## 4. Clone Repository

```bash
git clone https://github.com/<GITHUB_USERNAME>/revenue-system.git
cd revenue-system
```

(หรือถ้าเริ่มจากโฟลเดอร์นี้อยู่แล้ว ให้ตั้งค่า remote เอง)

```bash
git remote add origin https://github.com/<GITHUB_USERNAME>/revenue-system.git
```

## 5. ติดตั้ง Dependencies

```bash
npm install
```

## 6. สร้าง Google Spreadsheet

1. เข้า https://sheets.google.com
2. สร้าง Spreadsheet ใหม่ ตั้งชื่อ เช่น `Revenue System Database`
3. คัดลอก **Spreadsheet ID** จาก URL:

```text
https://docs.google.com/spreadsheets/d/SPREADSHEET_ID_ตรงนี้/edit
```

## 7. สร้าง System Sheet

ไม่ต้องสร้างเอง — ระบบจะสร้าง Sheet ชื่อ `System` พร้อม Header ให้อัตโนมัติเมื่อเรียก API ครั้งแรก
(หรือจะสร้าง Sheet ชื่อ `System` พร้อม Header แถวแรกตามนี้ล่วงหน้าก็ได้):

```text
business_id  business_name  sheet_name  status  created_by  created_at
```

## 8. Users Sheet (ทางเลือก)

ระบบนี้ออกแบบไว้สำหรับ **ผู้ใช้คนเดียว** ไม่มีหน้า Login หรือเลือกผู้ใช้ในเว็บอีกต่อไป — Frontend
จะส่ง `created_by = OWNER` ให้อัตโนมัติทุกครั้งที่บันทึกข้อมูล

ไม่จำเป็นต้องสร้าง Sheet ชื่อ `Users` ก็ได้ (ระบบจะสร้างอัตโนมัติเมื่อเรียก API ครั้งแรก และถ้าไม่มีข้อมูล
ผู้ใช้ ระบบจะแสดง `OWNER` ตรง ๆ) แต่ถ้าต้องการให้ประวัติรายการแสดงชื่อที่อ่านง่ายกว่านี้ สามารถสร้าง Sheet
`Users` แล้วเพิ่มแถวนี้ไว้ล่วงหน้าได้:

```text
user_id   display_name   status
OWNER     เจ้าของกิจการ   active
```

## 9. เปิด Apps Script

1. ใน Google Spreadsheet ที่สร้างไว้ ไปที่เมนู **Extensions > Apps Script**
2. จะเปิดหน้าต่าง Apps Script Editor ผูกกับ Spreadsheet นี้โดยอัตโนมัติ

## 10. ใส่ Backend Code

คัดลอกไฟล์ทั้งหมดในโฟลเดอร์ `google-apps-script/` ของโปรเจกต์นี้ไปสร้างเป็นไฟล์ในหน้า Apps Script Editor (ชื่อไฟล์ให้ตรงกัน):

```text
Code.gs
Config.gs
Utils.gs
SheetsService.gs
BusinessService.gs
TransactionService.gs
SlipStorageService.gs
AuthService.gs
```

และแก้ไฟล์ manifest ให้ตรงกับ `appsscript.json` ในโปรเจกต์นี้ (เปิดได้จาก Project Settings > แสดงไฟล์ appsscript.json)

## 11. ตั้ง Script Properties

ใน Apps Script Editor ไปที่ **Project Settings (⚙️)** > **Script Properties** > **Add script property** แล้วเพิ่ม:

| Key | Value |
|---|---|
| `SPREADSHEET_ID` | Spreadsheet ID จากข้อ 6 (จำเป็น) |
| `DRIVE_ROOT_FOLDER_ID` | Folder ID บน Google Drive ของคุณเองสำหรับเก็บรูปสลิป (ทางเลือก ถ้าไม่ใส่ระบบจะไม่เก็บรูปสลิปแต่ Transaction ยังบันทึกได้ปกติ) |
| `APP_PASSWORD` | รหัสผ่านสำหรับเข้าใช้งานเว็บ (จำเป็น) — ตั้งเป็นรหัสผ่านที่คุณต้องการเอง **ห้ามใส่ค่านี้ในโค้ด/README/Git ใด ๆ** ตั้งที่นี่ที่เดียวเท่านั้น |

ไม่ต้องตั้งค่า OCR API Key ใด ๆ — OCR ทำงานในเบราว์เซอร์ของผู้ใช้ด้วย Tesseract.js (ดู README.md ข้อ 14)

ระบบมี Login แบบรหัสผ่านเดียว (ไม่มีระบบสมาชิกหลายบัญชี) ป้องกันไม่ให้คนอื่นเข้าใช้งานเว็บได้โดยไม่ได้รับอนุญาต
ถ้ายังไม่ได้ตั้ง `APP_PASSWORD` ระบบจะปฏิเสธการ login ทุกครั้งพร้อมข้อความแจ้งให้ตั้งค่าก่อน

## 12. Deploy Apps Script Web App

1. กดปุ่ม **Deploy > New deployment**
2. เลือกประเภท (Type) เป็น **Web app**
3. ตั้งค่า:
   - Execute as: **Me**
   - Who has access: **Anyone** (จำเป็นเพื่อให้ GitHub Pages เรียกได้ — ระบบยังปลอดภัยเพราะไม่มี Secret หลุดออกมาและ Backend ตรวจสอบข้อมูลทุกครั้ง)
4. กด **Deploy** แล้วอนุญาตสิทธิ์ (Authorize) ตามที่ Google ขอ
5. คัดลอก **Web App URL** ที่ได้ (รูปแบบ `https://script.google.com/macros/s/XXXXX/exec`)

## 13. เอา Web App URL มาใส่ Frontend

```bash
cp .env.example .env
```

แก้ไฟล์ `.env`:

```env
VITE_API_URL=https://script.google.com/macros/s/XXXXXXXXXXXX/exec
VITE_GOOGLE_SHEET_URL=https://docs.google.com/spreadsheets/d/SPREADSHEET_ID_ตรงนี้/edit
```

## 14. Run React Local

```bash
npm run dev
```

เปิดเบราว์เซอร์ที่ URL ที่แสดงในเทอร์มินัล (ปกติ `http://localhost:5173/revenue-system/`)

## 15. ทดสอบ

- เปิดเว็บไซต์ ต้องเข้า Dashboard ทันทีโดยไม่มีหน้า Login
- เพิ่มธุรกิจใหม่ (ผ่าน Modal "+ เพิ่มธุรกิจ") ตรวจว่ามี Sheet ใหม่เกิดขึ้นใน Google Spreadsheet
- บันทึกเงินสด ตรวจว่าแถวใหม่ไปอยู่ใน Sheet ของธุรกิจนั้นถูกต้อง
- อัปโหลดสลิป ตรวจว่าเบราว์เซอร์แสดง "กำลังเตรียมระบบอ่านสลิป..." แล้วอ่านข้อมูลได้ (ครั้งแรกจะช้ากว่าปกติเพราะต้องโหลดโมเดลภาษา)
- ลองอัปโหลดรูปที่ไม่ใช่สลิป ตรวจว่าระบบแจ้ง "ไม่สามารถอ่านข้อมูลจากสลิปได้" และยังกรอกข้อมูลเองได้
- ลบธุรกิจที่สร้างไว้ทดสอบ (ผ่านเมนู ⋮ → ลบธุรกิจ) ตรวจว่า Sheet ของธุรกิจนั้นหายไปจาก Spreadsheet จริง และแถวใน Sheet `System` ถูกลบด้วย

## 16. Push GitHub

```bash
git add .
git commit -m "Initial revenue system"
git push -u origin main
```

## 17. Enable GitHub Pages

1. ไปที่ Repository บน GitHub > **Settings > Pages**
2. Source เลือก **GitHub Actions**
3. ไปที่ **Settings > Secrets and variables > Actions** เพิ่ม Repository secrets:
   - `VITE_API_URL` = Web App URL จากข้อ 12
   - `VITE_GOOGLE_SHEET_URL` = ลิงก์ Spreadsheet จากข้อ 6

Push ขึ้น branch `main` อีกครั้ง (หรือรัน workflow ผ่านแท็บ Actions) จะ trigger `.github/workflows/deploy.yml` ให้ build และ deploy อัตโนมัติ

## 18. เปิด HTTPS Website

หลัง GitHub Actions รันสำเร็จ เว็บไซต์จะอยู่ที่:

```text
https://<GITHUB_USERNAME>.github.io/revenue-system/
```

ระบบนี้ใช้ HTTPS โดยอัตโนมัติจาก GitHub Pages
