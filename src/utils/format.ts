const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export function todayLocalDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatPKR(value: number | string | null | undefined): string {
  const numeric = Number(value ?? 0);
  const safe = Number.isFinite(numeric) ? numeric : 0;
  return `Rs ${safe.toLocaleString('en-US', {maximumFractionDigits: 0})}`;
}

function parseYmdParts(value?: string | null): {year: number; month: number; day: number} | null {
  if (!value) {
    return null;
  }

  const trimmed = String(value).trim();
  if (!trimmed) {
    return null;
  }

  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (year && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return {year, month, day};
    }
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return {
    year: parsed.getFullYear(),
    month: parsed.getMonth() + 1,
    day: parsed.getDate(),
  };
}

export function formatDisplayDate(value?: string | null): string {
  const parts = parseYmdParts(value);
  if (!parts) {
    return '—';
  }

  return `${parts.day} ${MONTHS[parts.month - 1]} ${parts.year}`;
}

export function formatDateRange(start?: string | null, end?: string | null): string {
  const startParts = parseYmdParts(start);
  const endParts = parseYmdParts(end);

  if (!startParts && !endParts) {
    return '—';
  }

  if (!startParts) {
    return formatDisplayDate(end);
  }

  if (!endParts) {
    return formatDisplayDate(start);
  }

  if (
    startParts.year === endParts.year &&
    startParts.month === endParts.month &&
    startParts.day === endParts.day
  ) {
    return `${startParts.day} ${MONTHS[startParts.month - 1]} ${startParts.year}`;
  }

  if (startParts.year === endParts.year) {
    return `${startParts.day} ${MONTHS[startParts.month - 1]} → ${endParts.day} ${MONTHS[endParts.month - 1]} ${endParts.year}`;
  }

  return `${startParts.day} ${MONTHS[startParts.month - 1]} ${startParts.year} → ${endParts.day} ${MONTHS[endParts.month - 1]} ${endParts.year}`;
}

export function formatDisplayTime(value?: string | null): string {
  if (!value) {
    return '';
  }

  const trimmed = String(value).trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})/);
  if (!match) {
    return trimmed;
  }

  const hours24 = Number(match[1]);
  const minutes = match[2];
  if (!Number.isFinite(hours24) || hours24 < 0 || hours24 > 23) {
    return trimmed;
  }

  const suffix = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${minutes} ${suffix}`;
}

export function formatTimeRange(start?: string | null, end?: string | null): string {
  const startText = formatDisplayTime(start);
  const endText = formatDisplayTime(end);

  if (startText && endText) {
    return `${startText} – ${endText}`;
  }

  return startText || endText || '';
}
