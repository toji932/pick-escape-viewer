export function toText(value) {
  const text = String(value ?? '').trim();
  return text ? text : null;
}

export function toNullableNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}


function pad2(value) {
  return String(value).padStart(2, '0');
}

function formatDateParts(year, month, day) {
  if (!year || !month || !day) return null;
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

function excelSerialToDateText(value) {
  const serial = Number(value);
  if (!Number.isFinite(serial)) return null;
  const wholeDays = Math.floor(serial);
  if (wholeDays < 1) return null;
  const utcMs = (wholeDays - 25569) * 86400 * 1000;
  const date = new Date(utcMs);
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getUTCFullYear();
  if (year < 1900 || year > 2100) return null;
  return formatDateParts(year, date.getUTCMonth() + 1, date.getUTCDate());
}

export function toDateText(value) {
  if (value === null || value === undefined || value === '') return null;

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return formatDateParts(value.getFullYear(), value.getMonth() + 1, value.getDate());
  }

  if (typeof value === 'number') {
    return excelSerialToDateText(value) ?? toText(value);
  }

  const text = toText(value);
  if (!text) return null;

  if (/^\d+(?:\.\d+)?$/.test(text)) {
    return excelSerialToDateText(Number(text)) ?? text;
  }

  const normalized = text.replace(/[./年]/g, '-').replace(/月/g, '-').replace(/日/g, '');
  const match = normalized.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (match) {
    return formatDateParts(Number(match[1]), Number(match[2]), Number(match[3]));
  }

  return text;
}
