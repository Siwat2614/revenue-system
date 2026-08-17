/**
 * AuthService.gs
 * ระบบ Login "รหัสเดียวทั้งระบบ" (single-password) — ป้องกันไม่ให้คนอื่นเข้าใช้งานเว็บโดยไม่ได้รับอนุญาต
 * ไม่มีระบบสมาชิกหลายบัญชี ไม่มี user_id/username — มีแค่รหัสผ่านเดียวที่เจ้าของระบบตั้งเอง
 *
 * รหัสผ่านเก็บใน Script Properties (key: APP_PASSWORD) เท่านั้น ห้ามฝังในโค้ดไม่ว่ากรณีใด
 * Session token สร้างด้วย Utilities.getUuid() แล้วเก็บใน Script Properties เช่นกัน — ระบบผู้ใช้คนเดียว
 * จึงมี token ที่ active ได้ครั้งละ 1 ตัวเท่านั้น (login ใหม่จะทำให้ token เก่าใช้ไม่ได้ทันที)
 */

var AUTH_TOKEN_PROP_ = 'AUTH_TOKEN';
var AUTH_TOKEN_ISSUED_AT_PROP_ = 'AUTH_TOKEN_ISSUED_AT';
var AUTH_TOKEN_MAX_AGE_MS_ = 24 * 60 * 60 * 1000; // 24 ชั่วโมง

function login_(data) {
  var password = data && data.password;
  var expected = getScriptProp_('APP_PASSWORD');

  if (!expected) {
    throw new Error('ยังไม่ได้ตั้งค่า APP_PASSWORD ใน Script Properties กรุณาติดต่อผู้ดูแลระบบ');
  }
  if (!password || password !== expected) {
    throw new Error('รหัสผ่านไม่ถูกต้อง');
  }

  var token = Utilities.getUuid();
  var props = PropertiesService.getScriptProperties();
  props.setProperty(AUTH_TOKEN_PROP_, token);
  props.setProperty(AUTH_TOKEN_ISSUED_AT_PROP_, String(Date.now()));

  // ห้าม log token หรือ password ไม่ว่ากรณีใด
  return { token: token };
}

/**
 * logout ไม่จำเป็นต้องซับซ้อน — ถ้า token ที่ส่งมาตรงกับ token ที่ active อยู่ ให้ลบทิ้งเพื่อให้
 * session ใช้ต่อไม่ได้อีก ถ้าไม่ตรง/ไม่มี ก็แค่ไม่ทำอะไร (frontend จะล้าง local state เองอยู่แล้ว)
 */
function logout_(data) {
  var props = PropertiesService.getScriptProperties();
  var storedToken = props.getProperty(AUTH_TOKEN_PROP_);
  var incomingToken = data && data.auth_token;

  if (incomingToken && storedToken && incomingToken === storedToken) {
    props.deleteProperty(AUTH_TOKEN_PROP_);
    props.deleteProperty(AUTH_TOKEN_ISSUED_AT_PROP_);
  }
  return {};
}

/**
 * ตรวจ auth_token ก่อนอนุญาตให้เรียก action ที่ต้อง login — โยน Error ด้วยข้อความที่ frontend
 * ใช้แยกแยะ "ยังไม่ login" กับ "session หมดอายุ" เพื่อพากลับไปหน้า Login ให้ถูกต้อง
 */
function requireAuth_(authToken) {
  if (!authToken) {
    throw new Error('กรุณาเข้าสู่ระบบก่อน');
  }

  var props = PropertiesService.getScriptProperties();
  var storedToken = props.getProperty(AUTH_TOKEN_PROP_);
  var issuedAt = props.getProperty(AUTH_TOKEN_ISSUED_AT_PROP_);

  if (!storedToken || authToken !== storedToken) {
    throw new Error('กรุณาเข้าสู่ระบบก่อน');
  }

  var age = Date.now() - Number(issuedAt);
  if (!issuedAt || isNaN(age) || age > AUTH_TOKEN_MAX_AGE_MS_) {
    props.deleteProperty(AUTH_TOKEN_PROP_);
    props.deleteProperty(AUTH_TOKEN_ISSUED_AT_PROP_);
    throw new Error('Session หมดอายุ กรุณาเข้าสู่ระบบใหม่');
  }
}
