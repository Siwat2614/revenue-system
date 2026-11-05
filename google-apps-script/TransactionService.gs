/**
 * TransactionService.gs
 * บันทึกและอ่านรายรับ (transfer / cash) เฉพาะ Sheet ของธุรกิจที่ถูกต้องเท่านั้น
 */

function getUserDisplayName_(ss, userId) {
  var usersSheet = getUsersSheet_(ss);
  var users = sheetToObjects_(usersSheet);
  var found = users.filter(function (u) { return u.user_id === userId; })[0];
  return found ? found.display_name : userId;
}

function createCashTransaction_(data) {
  var amount = toNumber_(data.amount);
  if (amount === null || amount <= 0) throw new Error('จำนวนเงินต้องมากกว่า 0');
  if (!data.business_id) throw new Error('ไม่พบ business_id');

  return withLock_(function () {
    var ss = getSpreadsheet_();
    var ctx = getBusinessTransactionSheet_(ss, data.business_id);
    var existingIds = sheetToObjects_(ctx.sheet).map(function (t) { return t.transaction_id; });
    var transactionId = generateTransactionId_(existingIds);

    var record = {
      transaction_id: transactionId,
      date: data.date || Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Bangkok', 'yyyy-MM-dd'),
      time: data.time || Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Bangkok', 'HH:mm'),
      payment_method: 'cash',
      amount: amount,
      bank: '',
      payer_name: '',
      reference_number: '',
      description: data.description || '',
      slip_url: '',
      created_by: data.created_by || '',
      created_at: nowTimestamp_(),
      status: 'confirmed',
    };
    appendRowObject_(ctx.sheet, TRANSACTION_HEADERS, record, ['date', 'time', 'created_at']);
    return record;
  });
}

function findPossibleDuplicate_(sheet, amount, date, bank, referenceNumber) {
  var transactions = sheetToObjects_(sheet).filter(function (t) { return t.payment_method === 'transfer'; });
  return transactions.filter(function (t) {
    var sameAmount = Number(t.amount) === Number(amount);
    var sameDate = t.date === date;
    var sameBank = (t.bank || '').toLowerCase() === (bank || '').toLowerCase();
    var sameRef = referenceNumber && t.reference_number && String(t.reference_number) === String(referenceNumber);
    return (sameAmount && sameDate && sameBank) || sameRef;
  })[0] || null;
}

function createTransferTransaction_(data) {
  var amount = toNumber_(data.amount);
  if (amount === null || amount <= 0) throw new Error('จำนวนเงินต้องมากกว่า 0');
  if (!data.business_id) throw new Error('ไม่พบ business_id');
  if (!data.date || !isValidDateStr_(data.date)) throw new Error('วันที่ไม่ถูกต้อง');

  return withLock_(function () {
    var ss = getSpreadsheet_();
    var ctx = getBusinessTransactionSheet_(ss, data.business_id);

    if (!data.force_duplicate) {
      var dup = findPossibleDuplicate_(ctx.sheet, amount, data.date, data.bank, data.reference_number);
      if (dup) {
        return {
          duplicate_warning: {
            amount: dup.amount,
            date: dup.date,
            bank: dup.bank,
            transaction_id: dup.transaction_id,
          },
        };
      }
    }

    var existingIds = sheetToObjects_(ctx.sheet).map(function (t) { return t.transaction_id; });
    var transactionId = generateTransactionId_(existingIds);

    var record = {
      transaction_id: transactionId,
      date: data.date,
      time: data.time || '',
      payment_method: 'transfer',
      amount: amount,
      bank: data.bank || '',
      payer_name: data.payer_name || '',
      reference_number: data.reference_number || '',
      description: data.description || '',
      slip_url: data.slip_url || '',
      created_by: data.created_by || '',
      created_at: nowTimestamp_(),
      status: 'confirmed',
    };
    appendRowObject_(ctx.sheet, TRANSACTION_HEADERS, record, ['date', 'time', 'created_at', 'reference_number']);
    return record;
  });
}

function getTransactions_(data) {
  if (!data.business_id) throw new Error('ไม่พบ business_id');
  var ss = getSpreadsheet_();
  var ctx = getBusinessTransactionSheet_(ss, data.business_id);
  var transactions = sheetToObjects_(ctx.sheet);
  var usersById = {};
  sheetToObjects_(getUsersSheet_(ss)).forEach(function (u) {
    usersById[u.user_id] = u.display_name;
  });
  transactions.forEach(function (t) {
    t.created_by_name = usersById[t.created_by] || t.created_by;
  });
  return transactions;
}

function getTransaction_(data) {
  if (!data.business_id) throw new Error('ไม่พบ business_id');
  if (!data.transaction_id) throw new Error('ไม่พบ transaction_id');
  var ss = getSpreadsheet_();
  var ctx = getBusinessTransactionSheet_(ss, data.business_id);
  var transactions = sheetToObjects_(ctx.sheet);
  var found = transactions.filter(function (t) { return t.transaction_id === data.transaction_id; })[0];
  if (!found) throw new Error('ไม่พบรายการนี้');
  found.created_by_name = getUserDisplayName_(ss, found.created_by);
  return found;
}

function getDashboard_(data) {
  if (!data.business_id) throw new Error('ไม่พบ business_id');
  var ss = getSpreadsheet_();
  var ctx = getBusinessTransactionSheet_(ss, data.business_id);
  var transactions = sheetToObjects_(ctx.sheet);

  var tz = Session.getScriptTimeZone() || 'Asia/Bangkok';
  var today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  var currentMonth = Utilities.formatDate(new Date(), tz, 'yyyy-MM');

  var todayTx = transactions.filter(function (t) { return t.date === today; });
  var monthTx = transactions.filter(function (t) { return String(t.date).indexOf(currentMonth) === 0; });

  var sum = function (list) {
    return list.reduce(function (acc, t) { return acc + (Number(t.amount) || 0); }, 0);
  };
  var byMethod = function (list, method) {
    return sum(list.filter(function (t) { return t.payment_method === method; }));
  };

  return {
    today_total: sum(todayTx),
    today_transfer: byMethod(todayTx, 'transfer'),
    today_cash: byMethod(todayTx, 'cash'),
    today_count: todayTx.length,
    month_total: sum(monthTx),
    month_transfer: byMethod(monthTx, 'transfer'),
    month_cash: byMethod(monthTx, 'cash'),
    month_count: monthTx.length,
  };
}

/**
 * คำนวณ % เปลี่ยนแปลงระหว่างเดือนนี้กับเดือนก่อนอย่างปลอดภัย
 * ป้องกัน NaN / Infinity / Division by Zero ตามที่กำหนด — ปัดเศษ 2 ตำแหน่ง
 */
function calcRevenueChangePercent_(current, previous) {
  if (!previous || previous === 0) return null; // ไม่มีข้อมูลเดือนก่อนให้เทียบ
  if (current === previous) return 0;
  var percent = ((current - previous) / previous) * 100;
  return Math.round(percent * 100) / 100;
}

function getMonthlySummary_(data) {
  if (!data.business_id) throw new Error('ไม่พบ business_id');
  var year = Number(data.year);
  var month = Number(data.month);
  if (!year || !month) throw new Error('ไม่พบปีหรือเดือน');

  var ss = getSpreadsheet_();
  var ctx = getBusinessTransactionSheet_(ss, data.business_id);
  var transactions = sheetToObjects_(ctx.sheet);

  var sum = function (list) {
    return list.reduce(function (acc, t) { return acc + (Number(t.amount) || 0); }, 0);
  };
  var revenueOfMonth = function (y, m) {
    var prefix = y + '-' + String(m).padStart(2, '0');
    return transactions.filter(function (t) { return String(t.date).indexOf(prefix) === 0; });
  };

  var monthTx = revenueOfMonth(year, month);

  var prevMonth = month === 1 ? 12 : month - 1;
  var prevYear = month === 1 ? year - 1 : year;
  var previousMonthTx = revenueOfMonth(prevYear, prevMonth);

  var dailyMap = {};
  monthTx.forEach(function (t) {
    dailyMap[t.date] = (dailyMap[t.date] || 0) + (Number(t.amount) || 0);
  });
  var daily = Object.keys(dailyMap).sort().map(function (date) {
    return { date: date, total: dailyMap[date] };
  });

  var currentRevenue = sum(monthTx);
  var previousRevenue = sum(previousMonthTx);

  return {
    total: currentRevenue,
    transfer_total: sum(monthTx.filter(function (t) { return t.payment_method === 'transfer'; })),
    cash_total: sum(monthTx.filter(function (t) { return t.payment_method === 'cash'; })),
    count: monthTx.length,
    daily: daily,
    current_revenue: currentRevenue,
    previous_revenue: previousRevenue,
    revenue_change_percent: calcRevenueChangePercent_(currentRevenue, previousRevenue),
  };
}
