export function parseDDMMYYYYToDate(dateStr) {
  const [day, month, year] = dateStr.split("-");
  if (!day || !month || !year) {
    throw new Error("Invalid date format, expected dd-MM-yyyy");
  }
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
}

export function convertDatetoString(date) {
  if (!date) return null;

  const d = date.getDate().toString().padStart(2, "0");
  const m = (date.getMonth() + 1).toString().padStart(2, "0");
  const y = date.getFullYear();
  return `${d}-${m}-${y}`;
}