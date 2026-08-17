/**
 * Config.gs
 * ค่าคงที่และการอ่านค่า Script Properties
 * ตั้งค่าได้ที่ Project Settings > Script Properties ใน Apps Script Editor
 */

var SHEET_SYSTEM = 'System';
var SHEET_USERS = 'Users';

var SYSTEM_HEADERS = ['business_id', 'business_name', 'sheet_name', 'status', 'created_by', 'created_at'];
var USERS_HEADERS = ['user_id', 'display_name', 'status'];
var TRANSACTION_HEADERS = [
  'transaction_id', 'date', 'time', 'payment_method', 'amount', 'bank',
  'payer_name', 'reference_number', 'description', 'slip_url',
  'created_by', 'created_at', 'status',
];

function getScriptProp_(key) {
  return PropertiesService.getScriptProperties().getProperty(key);
}

function getSpreadsheetId_() {
  var id = getScriptProp_('SPREADSHEET_ID');
  if (!id) {
    throw new Error('ยังไม่ได้ตั้งค่า SPREADSHEET_ID ใน Script Properties');
  }
  return id;
}

function getDriveFolderId_() {
  // Optional: ถ้าไม่ตั้งค่า ระบบจะไม่อัปโหลดสลิปไปยัง Drive (ยังบันทึก Transaction ได้ปกติ)
  // ใช้ Google Drive ของผู้ใช้เองผ่าน Apps Script — ไม่มีค่าใช้จ่ายเพิ่มเติม
  return getScriptProp_('DRIVE_ROOT_FOLDER_ID') || null;
}
