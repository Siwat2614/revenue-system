/**
 * SheetsService.gs
 * เข้าถึง Google Spreadsheet หลักตาม SPREADSHEET_ID ใน Script Properties เท่านั้น
 * ห้ามรับ Spreadsheet ID / Sheet ID จาก Frontend
 */

function getSpreadsheet_() {
  return SpreadsheetApp.openById(getSpreadsheetId_());
}

function getOrCreateSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getSystemSheet_(ss) {
  return getOrCreateSheet_(ss, SHEET_SYSTEM, SYSTEM_HEADERS);
}

function getUsersSheet_(ss) {
  return getOrCreateSheet_(ss, SHEET_USERS, USERS_HEADERS);
}

/**
 * อ่านข้อมูลทั้ง Sheet เป็น array ของ object โดยใช้แถวแรกเป็น header
 */
function sheetToObjects_(sheet) {
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0];
  var rows = values.slice(1);
  return rows
    .filter(function (row) {
      return row.some(function (cell) {
        return cell !== '' && cell !== null;
      });
    })
    .map(function (row) {
      var obj = {};
      headers.forEach(function (h, i) {
        obj[h] = row[i];
      });
      return obj;
    });
}

/**
 * เพิ่มแถวใหม่ท้าย Sheet จาก object
 * textColumns: รายชื่อ header ที่ต้องบังคับเป็นข้อความล้วน (Plain text) เพื่อกัน Google Sheets
 * แปลงค่าที่หน้าตาเหมือนวันที่/เวลา/ตัวเลขยาว ๆ ให้กลายเป็น Date หรือเลขทศนิยมโดยไม่ตั้งใจ
 * ซึ่งจะทำให้การเทียบ string เช่น t.date === today ผิดพลาดทันที
 */
function appendRowObject_(sheet, headers, obj, textColumns) {
  var row = headers.map(function (h) {
    return obj[h] !== undefined && obj[h] !== null ? obj[h] : '';
  });
  sheet.appendRow(row);

  if (textColumns && textColumns.length > 0) {
    var lastRow = sheet.getLastRow();
    textColumns.forEach(function (name) {
      var idx = headers.indexOf(name);
      if (idx === -1 || row[idx] === '') return;
      var cell = sheet.getRange(lastRow, idx + 1);
      cell.setNumberFormat('@');
      cell.setValue(String(row[idx]));
    });
  }
}

/**
 * หา business ที่ active/inactive จาก System sheet ด้วย business_id
 * เป็นจุดเดียวที่ Backend ใช้ตัดสินใจว่าจะเขียนข้อมูลลง Sheet ไหน — Frontend ไม่มีสิทธิ์กำหนดเอง
 */
function findBusinessById_(ss, businessId) {
  var systemSheet = getSystemSheet_(ss);
  var businesses = sheetToObjects_(systemSheet);
  for (var i = 0; i < businesses.length; i++) {
    if (businesses[i].business_id === businessId) return businesses[i];
  }
  return null;
}

function getBusinessTransactionSheet_(ss, businessId) {
  var business = findBusinessById_(ss, businessId);
  if (!business) {
    throw new Error('ไม่พบธุรกิจนี้ในระบบ');
  }
  if (business.status !== 'active') {
    throw new Error('ธุรกิจนี้ถูกปิดใช้งานแล้ว ไม่สามารถบันทึกรายการใหม่ได้');
  }
  var sheet = ss.getSheetByName(business.sheet_name);
  if (!sheet) {
    throw new Error('ไม่พบ Sheet ของธุรกิจนี้ กรุณาติดต่อผู้ดูแลระบบ');
  }
  return { business: business, sheet: sheet };
}
