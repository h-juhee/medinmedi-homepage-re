const ALLOWED_ORIGINS = ['http://localhost:8765', 'http://127.0.0.1:8765', 'https://medinmedi.com', 'https://www.medinmedi.com'];
const SERVICES = ['병원 마케팅', 'GEO / AI 검색', '홈페이지 제작', '브랜딩 / 디자인', '영상 제작', '기타 문의'];

function doPost(e) {
  const p = (e && e.parameter) || {};
  const origin = ALLOWED_ORIGINS.indexOf(p.origin) >= 0 ? p.origin : '';
  const id = String(p.requestId || '').replace(/[^a-zA-Z0-9-]/g, '').slice(0, 80);
  let result = { type: 'medi-inquiry-result', requestId: id, ok: false };
  try {
    if (!origin || !/^[a-zA-Z0-9-]{20,80}$/.test(id) || p.website) throw new Error('Invalid request');
    const company = String(p.company || '').trim();
    const phone = String(p.phone || '').trim();
    const message = String(p.message || '').trim();
    const services = JSON.parse(p.services || '[]');
    if (!company || company.length > 100 || !/^[0-9+()\s-]{7,30}$/.test(phone) || phone.replace(/\D/g, '').length < 7 || !message || message.length > 2000) throw new Error('Invalid fields');
    if (!Array.isArray(services) || services.length > SERVICES.length || services.some(s => SERVICES.indexOf(s) < 0)) throw new Error('Invalid services');
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) throw new Error('Busy');
    try {
      const cache = CacheService.getScriptCache();
      if (!cache.get(id)) {
        // Set INQUIRY_SPREADSHEET_ID in Apps Script > Project Settings > Script Properties before deploying.
        const spreadsheetId = PropertiesService.getScriptProperties().getProperty('INQUIRY_SPREADSHEET_ID');
        if (!spreadsheetId) throw new Error('Missing spreadsheet configuration');
        const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName('문의 접수');
        if (!sheet || sheet.getRange('A1').getValue() !== '접수 일시') throw new Error('Sheet unavailable');
        const row = sheet.getLastRow() + 1;
        if (row > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), 100);
        // Prefix user strings with an apostrophe so Sheets never interprets them as formulas.
        const literal = text => "'" + text;
        sheet.getRange(row, 1, 1, 5).setValues([[new Date(), literal(company), literal(phone), literal([...new Set(services)].join(', ')), literal(message)]]);
        sheet.getRange(row, 1).setNumberFormat('yyyy-mm-dd hh:mm');
        sheet.getRange(row, 3).setNumberFormat('@');
        sheet.getRange(row, 4, 1, 2).setWrap(true);
        SpreadsheetApp.flush();
        cache.put(id, 'saved', 21600);
      }
      result.ok = true;
    } finally { lock.releaseLock(); }
  } catch (error) {
    result.message = '접수하지 못했어요. 잠시 후 다시 시도해주세요.';
  }
  // Only a write acknowledgement is returned; no sheet contents or contact details are exposed.
  const json = JSON.stringify(result).replace(/</g, '\\u003c');
  return HtmlService.createHtmlOutput('<!doctype html><script>window.top.postMessage(' + json + ',' + JSON.stringify(origin || 'https://medinmedi.com') + ');</script>')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doGet() {
  return ContentService.createTextOutput('MEDI&MEDI inquiry endpoint. POST only.');
}
