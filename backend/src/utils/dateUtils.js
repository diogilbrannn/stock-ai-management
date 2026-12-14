function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}-${month}-${day}`;
}

function getTodayIso(now = new Date()) {
  return formatLocalDate(now);
}

function getOffsetDateIso(daysAgo, now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() - Number(daysAgo));
  return formatLocalDate(d);
}

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function isFutureDate(dateStr, now = new Date()) {
  return dateStr > getTodayIso(now);
}

function isWithinLastNDays(dateStr, days = 7, now = new Date()) {
  if (!isValidIsoDate(dateStr)) return false;
  const start = getOffsetDateIso(days - 1, now);
  const end = getTodayIso(now);
  return dateStr >= start && dateStr <= end;
}

module.exports = {
  getTodayIso,
  getOffsetDateIso,
  isValidIsoDate,
  isFutureDate,
  isWithinLastNDays
};
