/**
 * Code.gs
 * จุดเข้า (entry point) ของ Web App — รับ action จาก Frontend แล้วส่งต่อไปยัง Service ที่เกี่ยวข้อง
 * ใช้ POST เดียวเพื่อหลีกเลี่ยงปัญหา CORS preflight ของ Apps Script Web App
 */

function doPost(e) {
  return handleRequest_(e);
}

function doGet(e) {
  // รองรับ GET สำหรับ action ที่ไม่มีผลข้างเคียง (อ่านอย่างเดียว) เผื่อทดสอบผ่าน URL
  return handleRequest_(e);
}

function handleRequest_(e) {
  try {
    var action;
    var data;
    var authToken;

    if (e.postData && e.postData.contents) {
      var body = JSON.parse(e.postData.contents);
      action = body.action;
      data = body.data || {};
      authToken = body.auth_token || '';
    } else {
      action = e.parameter.action;
      data = e.parameter;
      authToken = e.parameter.auth_token || '';
    }

    if (!action) throw new Error('ไม่พบ action ที่ต้องการเรียกใช้');

    var result = routeAction_(action, data, authToken);
    return jsonOutput_(successResponse_(result));
  } catch (err) {
    return jsonOutput_(errorResponse_(err && err.message ? err.message : String(err)));
  }
}

// action ที่เรียกได้โดยไม่ต้อง login (ตอนนี้มีแค่ login เอง) — action อื่นทั้งหมดต้องผ่าน requireAuth_ ก่อนเสมอ
var PUBLIC_ACTIONS_ = { login: true };

function routeAction_(action, data, authToken) {
  if (!PUBLIC_ACTIONS_[action]) {
    requireAuth_(authToken);
  }

  switch (action) {
    case 'login':
      return login_(data);
    case 'logout':
      return logout_({ auth_token: authToken });
    case 'getBusinesses':
      return getBusinesses_();
    case 'createBusiness':
      return createBusiness_(data);
    case 'updateBusiness':
      return updateBusiness_(data);
    case 'deleteBusiness':
      return deleteBusiness_(data);
    case 'getDashboard':
      return getDashboard_(data);
    case 'getTransactions':
      return getTransactions_(data);
    case 'getTransaction':
      return getTransaction_(data);
    case 'createCashTransaction':
      return createCashTransaction_(data);
    case 'createTransferTransaction':
      return createTransferTransaction_(data);
    case 'uploadSlip':
      return uploadSlip_(data);
    case 'getMonthlySummary':
      return getMonthlySummary_(data);
    default:
      throw new Error('ไม่รู้จัก action: ' + action);
  }
}
