/**
 * Utils.gs
 * Helper functions ที่ใช้ร่วมกันทั้งระบบ
 */

function successResponse_(data, message) {
  return { success: true, data: data, message: message || '' };
}

function errorResponse_(message) {
  return { success: false, data: null, message: message || 'เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ' };
}

function jsonOutput_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/**
 * สร้าง ID ที่ไม่ซ้ำแม้เรียกพร้อมกันจากผู้ใช้หลายคน โดยใช้ LockService ป้องกัน race condition
 */
function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function generateBusinessId_(existingIds) {
  var maxNum = 0;
  existingIds.forEach(function (id) {
    var match = /^SHOP-(\d+)$/.exec(id);
    if (match) maxNum = Math.max(maxNum, parseInt(match[1], 10));
  });
  var next = maxNum + 1;
  return 'SHOP-' + String(next).padStart(3, '0');
}

function generateTransactionId_(existingIds) {
  var maxNum = 0;
  existingIds.forEach(function (id) {
    var match = /^TXN-(\d+)$/.exec(id);
    if (match) maxNum = Math.max(maxNum, parseInt(match[1], 10));
  });
  var next = maxNum + 1;
  return 'TXN-' + String(next).padStart(6, '0');
}

/**
 * ทำให้ชื่อธุรกิจปลอดภัยสำหรับใช้เป็นชื่อ Google Sheet Tab
 * Google Sheet ห้ามใช้ \ / ? * [ ] : และห้ามยาวเกิน 100 ตัวอักษร
 */
function sanitizeSheetName_(name) {
  var cleaned = name.replace(/[\\/?*[\]:]/g, '').trim();
  return cleaned.substring(0, 90);
}

function nowTimestamp_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss');
}

function isValidDateStr_(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function toNumber_(value) {
  var n = Number(value);
  return isNaN(n) ? null : n;
}
