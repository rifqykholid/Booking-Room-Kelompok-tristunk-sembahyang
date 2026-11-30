export const OPERATING_START_HOUR = 8;
export const OPERATING_END_HOUR = 20;

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Format hour integer to HH:00 string.
 * @param {number} hour
 * @returns {string}
 */
export function formatHour(hour) {
  return `${String(hour).padStart(2, '0')}:00`;
}

/**
 * Validate YYYY-MM-DD date string.
 * @param {string} dateStr
 * @returns {boolean}
 */
export function isValidDate(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr)) return false;
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(dateStr);
}

/**
 * Validate HH:MM time string.
 * @param {string} timeStr
 * @returns {boolean}
 */
export function isValidTime(timeStr) {
  return typeof timeStr === 'string' && TIME_REGEX.test(timeStr);
}

/**
 * Convert HH:MM time string into total minutes from midnight.
 * @param {string} timeStr
 * @returns {number}
 */
export function timeToMinutes(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Validate booking date and time range.
 * @param {string} date
 * @param {string} startTime
 * @param {string} endTime
 * @returns {string | null} Error message in Indonesian or null if valid.
 */
export function validateScheduleInput(date, startTime, endTime) {
  if (!isValidDate(date)) {
    return 'Format tanggal harus YYYY-MM-DD yang valid.';
  }
  if (!isValidTime(startTime) || !isValidTime(endTime)) {
    return 'Format jam mulai dan jam selesai harus HH:MM (contoh: 09:00).';
  }
  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);
  if (startMin >= endMin) {
    return 'Jam selesai harus lebih besar dari jam mulai.';
  }
  if (startMin < OPERATING_START_HOUR * 60 || endMin > OPERATING_END_HOUR * 60) {
    return `Jam operasional ruang belajar adalah ${formatHour(OPERATING_START_HOUR)} sampai ${formatHour(OPERATING_END_HOUR)}.`;
  }
  return null;
}

/**
 * Check if two time intervals [startA, endA) and [startB, endB) overlap.
 * Adjacent intervals like 09:00-10:00 and 10:00-11:00 do NOT overlap.
 * @param {string} startA
 * @param {string} endA
 * @param {string} startB
 * @param {string} endB
 * @returns {boolean}
 */
export function timesOverlap(startA, endA, startB, endB) {
  return timeToMinutes(startA) < timeToMinutes(endB) && timeToMinutes(endA) > timeToMinutes(startB);
}

/**
 * Build standard 1-hour availability slots from 08:00 to 20:00 for a room on a date.
 * Rejected bookings do not block slots.
 * @param {Array<{ id: number, start_time: string, end_time: string, status: string, user_name?: string }>} bookings
 * @returns {Array<{ start_time: string, end_time: string, available: boolean, status: string, booking_id: number | null }>}
 */
export function buildDailySlots(bookings) {
  const activeBookings = bookings.filter((b) => b.status !== 'rejected');
  const slots = [];

  for (let hour = OPERATING_START_HOUR; hour < OPERATING_END_HOUR; hour += 1) {
    const slotStart = formatHour(hour);
    const slotEnd = formatHour(hour + 1);
    const conflict = activeBookings.find((b) =>
      timesOverlap(slotStart, slotEnd, b.start_time, b.end_time)
    );

    slots.push({
      start_time: slotStart,
      end_time: slotEnd,
      available: !conflict,
      status: conflict ? conflict.status : 'available',
      booking_id: conflict ? conflict.id : null,
    });
  }

  return slots;
}
