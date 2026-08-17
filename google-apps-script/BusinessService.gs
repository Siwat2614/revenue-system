/**
 * BusinessService.gs
 * จัดการธุรกิจ: สร้าง, แก้ไข, ปิด/เปิดใช้งาน, ดึงรายการ
 */

function getBusinesses_() {
  var ss = getSpreadsheet_();
  var systemSheet = getSystemSheet_(ss);
  return sheetToObjects_(systemSheet);
}

function createBusiness_(data) {
  var name = (data.business_name || '').trim();
  if (!name) throw new Error('กรุณากรอกชื่อธุรกิจ');
  if (/[\\/?*[\]:]/.test(name)) throw new Error('ชื่อธุรกิจมีอักขระที่ไม่รองรับ');

  return withLock_(function () {
    var ss = getSpreadsheet_();
    var systemSheet = getSystemSheet_(ss);
    var businesses = sheetToObjects_(systemSheet);

    var nameExists = businesses.some(function (b) {
      return String(b.business_name).trim().toLowerCase() === name.toLowerCase();
    });
    if (nameExists) throw new Error('มีชื่อธุรกิจนี้อยู่แล้ว');

    var businessId = generateBusinessId_(businesses.map(function (b) { return b.business_id; }));
    var sheetName = sanitizeSheetName_(name);

    var suffix = 1;
    var finalSheetName = sheetName;
    while (ss.getSheetByName(finalSheetName)) {
      suffix += 1;
      finalSheetName = sheetName + ' (' + suffix + ')';
    }

    var newSheet = ss.insertSheet(finalSheetName);
    newSheet.appendRow(TRANSACTION_HEADERS);
    newSheet.setFrozenRows(1);

    var record = {
      business_id: businessId,
      business_name: name,
      sheet_name: finalSheetName,
      status: 'active',
      created_by: data.created_by || '',
      created_at: nowTimestamp_(),
    };
    appendRowObject_(systemSheet, SYSTEM_HEADERS, record, ['created_at']);

    return record;
  });
}

function updateBusiness_(data) {
  var businessId = data.business_id;
  var newName = (data.business_name || '').trim();
  if (!businessId) throw new Error('ไม่พบ business_id');
  if (!newName) throw new Error('กรุณากรอกชื่อธุรกิจ');
  if (/[\\/?*[\]:]/.test(newName)) throw new Error('ชื่อธุรกิจมีอักขระที่ไม่รองรับ');

  return withLock_(function () {
    var ss = getSpreadsheet_();
    var systemSheet = getSystemSheet_(ss);
    var values = systemSheet.getDataRange().getValues();
    var headers = values[0];
    var idIdx = headers.indexOf('business_id');
    var nameIdx = headers.indexOf('business_name');
    var sheetNameIdx = headers.indexOf('sheet_name');

    for (var i = 1; i < values.length; i++) {
      if (values[i][idIdx] === businessId) continue;
      if (String(values[i][nameIdx]).trim().toLowerCase() === newName.toLowerCase()) {
        throw new Error('มีชื่อธุรกิจนี้อยู่แล้ว');
      }
    }

    for (var r = 1; r < values.length; r++) {
      if (values[r][idIdx] === businessId) {
        var oldSheetName = values[r][sheetNameIdx];
        systemSheet.getRange(r + 1, nameIdx + 1).setValue(newName);

        // เปลี่ยนชื่อ Sheet Tab ตามไปด้วย แต่ business_id ไม่เปลี่ยน ข้อมูลเดิมไม่หาย
        var sheet = ss.getSheetByName(oldSheetName);
        if (sheet) {
          var targetName = sanitizeSheetName_(newName);
          var suffix = 1;
          var finalName = targetName;
          while (ss.getSheetByName(finalName) && finalName !== oldSheetName) {
            suffix += 1;
            finalName = targetName + ' (' + suffix + ')';
          }
          if (finalName !== oldSheetName) {
            sheet.setName(finalName);
            systemSheet.getRange(r + 1, sheetNameIdx + 1).setValue(finalName);
          }
        }
        return { business_id: businessId, business_name: newName };
      }
    }
    throw new Error('ไม่พบธุรกิจนี้');
  });
}

/**
 * ลบธุรกิจถาวร — ลบทั้ง Sheet ของธุรกิจและแถวใน System registry
 * Frontend ส่งมาแค่ business_id เท่านั้น ห้ามรับ sheet_name/sheet_id จาก Frontend
 * ต้องตรวจสอบให้แน่ใจทุกขั้นตอนก่อนลบจริง เพราะย้อนกลับไม่ได้
 */
function deleteBusiness_(data) {
  var businessId = data.business_id;
  if (!businessId) throw new Error('ไม่พบ business_id');

  return withLock_(function () {
    var ss = getSpreadsheet_();
    var systemSheet = getSystemSheet_(ss);
    var values = systemSheet.getDataRange().getValues();
    var headers = values[0];
    var idIdx = headers.indexOf('business_id');
    var sheetNameIdx = headers.indexOf('sheet_name');

    var targetRow = -1;
    var sheetName = null;
    for (var r = 1; r < values.length; r++) {
      if (values[r][idIdx] === businessId) {
        targetRow = r;
        sheetName = values[r][sheetNameIdx];
        break;
      }
    }

    if (targetRow === -1) throw new Error('ไม่พบธุรกิจนี้ในระบบ');
    if (!sheetName) throw new Error('ข้อมูล Sheet ของธุรกิจนี้ไม่ถูกต้อง');

    // ห้ามลบ Sheet ระบบไม่ว่ากรณีใด ๆ แม้ registry จะชี้มาผิดพลาด
    if (sheetName === SHEET_SYSTEM || sheetName === SHEET_USERS) {
      throw new Error('ไม่สามารถลบ Sheet ระบบได้');
    }

    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) throw new Error('ไม่พบ Sheet ของธุรกิจนี้');
    if (sheet.getSheetId() === systemSheet.getSheetId()) {
      throw new Error('ไม่สามารถลบ Sheet ระบบได้');
    }

    ss.deleteSheet(sheet);
    systemSheet.deleteRow(targetRow + 1);

    return { business_id: businessId };
  });
}
