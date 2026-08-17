/**
 * SlipStorageService.gs
 * เก็บรูปสลิปไว้ที่ Google Drive ของผู้ใช้ (ทางเลือก, ไม่มีค่าใช้จ่าย)
 *
 * ระบบนี้ไม่ใช้ OCR ฝั่ง Backend อีกต่อไป — OCR ทำงานในเบราว์เซอร์ของผู้ใช้ทั้งหมด
 * ด้วย Tesseract.js (ดู src/services/ocrService.js) ฟังก์ชันในไฟล์นี้มีหน้าที่เดียวคือ
 * เก็บรูปสลิปไว้อ้างอิงย้อนหลังผ่าน slip_url เท่านั้น
 *
 * ถ้าไม่ตั้งค่า Script Property `DRIVE_ROOT_FOLDER_ID` ระบบจะไม่เก็บรูปสลิป
 * แต่ Transaction หลักยังบันทึกได้ตามปกติ (slip_url จะเป็นค่าว่าง)
 */

function uploadSlip_(data) {
  if (!data.business_id) throw new Error('ไม่พบ business_id');
  if (!data.image_base64) throw new Error('ไม่พบรูปสลิป');

  var ss = getSpreadsheet_();
  var business = findBusinessById_(ss, data.business_id);
  if (!business) throw new Error('ไม่พบธุรกิจนี้ในระบบ');
  if (business.status !== 'active') throw new Error('ธุรกิจนี้ถูกปิดใช้งานแล้ว');

  var slipUrl = '';
  try {
    slipUrl = uploadSlipToDrive_(business.business_name, data.image_base64, data.mime_type, data.file_name);
  } catch (e) {
    // การอัปโหลด Drive ล้มเหลวไม่ควรทำให้ Flow หลักล้มเหลว — คืนค่าว่างแทน
    slipUrl = '';
  }
  return { slip_url: slipUrl };
}

function uploadSlipToDrive_(businessName, imageBase64, mimeType, fileName) {
  var rootFolderId = getDriveFolderId_();
  if (!rootFolderId) return '';

  var rootFolder = DriveApp.getFolderById(rootFolderId);
  var businessFolderName = sanitizeSheetName_(businessName);
  var folders = rootFolder.getFoldersByName(businessFolderName);
  var businessFolder = folders.hasNext() ? folders.next() : rootFolder.createFolder(businessFolderName);

  var blob = Utilities.newBlob(Utilities.base64Decode(imageBase64), mimeType || 'image/jpeg', fileName || 'slip.jpg');
  var file = businessFolder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://drive.google.com/uc?id=' + file.getId();
}
