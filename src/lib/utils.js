import {
  format, isToday, isTomorrow, isYesterday, differenceInCalendarDays, parseISO, isValid,
} from 'date-fns';

export const uid = (p = '') =>
  p + (globalThis.crypto?.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10));

export const toDate = (v) => {
  if (!v) return null;
  if (v instanceof Date) return v;
  const d = parseISO(v);
  return isValid(d) ? d : null;
};

export const ymd = (d) => format(d, 'yyyy-MM-dd');
export const todayStr = () => ymd(new Date());

/** Money formatting. compact → ₹1.2L / ₹85K style (Indian system for ₹). */
export function fmtMoney(v, { currency = '₹', compact = false } = {}) {
  const n = Number(v) || 0;
  if (compact) {
    if (currency === '₹') {
      if (n >= 1e7) return `${currency}${trim(n / 1e7)}Cr`;
      if (n >= 1e5) return `${currency}${trim(n / 1e5)}L`;
    } else if (n >= 1e6) return `${currency}${trim(n / 1e6)}M`;
    if (n >= 1e3) return `${currency}${trim(n / 1e3)}K`;
    return `${currency}${n}`;
  }
  return currency + n.toLocaleString(currency === '₹' ? 'en-IN' : 'en-US');
}
const trim = (x) => (Math.round(x * 10) / 10).toString();

export function relDay(v) {
  const d = toDate(v);
  if (!d) return '';
  if (isToday(d)) return 'Today';
  if (isTomorrow(d)) return 'Tomorrow';
  if (isYesterday(d)) return 'Yesterday';
  const diff = differenceInCalendarDays(d, new Date());
  if (diff > 0 && diff < 7) return format(d, 'EEEE');
  return format(d, diff > 300 || diff < -300 ? 'd MMM yyyy' : 'd MMM');
}

export function timeAgo(v) {
  const d = toDate(v);
  if (!d) return '';
  const s = Math.round((Date.now() - d.getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return format(d, 'd MMM yyyy');
}

export const daysUntil = (v) => {
  const d = toDate(v);
  return d ? differenceInCalendarDays(d, new Date()) : null;
};

export const initials = (name = '') =>
  name.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';

export function download(filename, content, type = 'text/plain') {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function toCSV(rows) {
  if (!rows.length) return '';
  const cols = Object.keys(rows[0]);
  const esc = (v) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
}

/** Build an RFC 5545 calendar so events can be imported into Google/Outlook/Apple Calendar. */
export function toICS(events) {
  const stamp = (d) => format(d, "yyyyMMdd'T'HHmmss");
  const esc = (s = '') => String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AgencyCRM//Calendar//EN', 'CALSCALE:GREGORIAN'];
  for (const e of events) {
    const s = toDate(e.start);
    const en = toDate(e.end) || s;
    lines.push('BEGIN:VEVENT', `UID:${e.id}@agencycrm`, `DTSTAMP:${stamp(new Date())}`);
    if (e.allDay) {
      lines.push(`DTSTART;VALUE=DATE:${format(s, 'yyyyMMdd')}`);
    } else {
      lines.push(`DTSTART:${stamp(s)}`, `DTEND:${stamp(en)}`);
    }
    lines.push(`SUMMARY:${esc(e.title)}`);
    if (e.location) lines.push(`LOCATION:${esc(e.location)}`);
    if (e.notes) lines.push(`DESCRIPTION:${esc(e.notes)}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export const cx = (...a) => a.filter(Boolean).join(' ');
