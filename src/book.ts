// The appointment book: what can be booked, what is free, and reading a slot out of a model's arguments.

export const BARBERS = ['sami', 'dayo', 'luca'] as const;
export const SERVICES = {
  cut: { minutes: 30, price: 30 },
  fade: { minutes: 60, price: 40 },
  beard: { minutes: 30, price: 20 },
  cut_and_beard: { minutes: 60, price: 45 },
} as const;
export const OPENS = 10 * 60;
export const CLOSES = 19 * 60;
export const STEP = 30;

export type Barber = (typeof BARBERS)[number];
export type Service = keyof typeof SERVICES;
export interface Slot { date: string; time: string; barber: Barber; service: Service }
// `other` marks a booking someone else made after the page loaded.
export interface Booking extends Slot { other?: boolean }

export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
export const TIMES = Array.from({ length: (CLOSES - OPENS) / STEP }, (_, i) => toTime(OPENS + i * STEP));

// The Swedish locale writes a local date as YYYY-MM-DD, where toISOString would give the UTC day.
export const isoDate = (date: Date) => date.toLocaleDateString('sv');

// The next six days the shop opens. It closes on Sundays, and today drops out once its last slot has passed.
export function openDays(now: Date): string[] {
  const days: string[] = [];
  for (let i = 0; days.length < 6; i += 1) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const over = i === 0 && now.getHours() * 60 + now.getMinutes() >= CLOSES - STEP;
    if (day.getDay() !== 0 && !over) {
      days.push(isoDate(day));
    }
  }
  return days;
}

// shortcut: other people's bookings are invented from a hash, swap for the shop's real calendar when there is one
export function takenByRegulars(date: string, barber: Barber, time: string): boolean {
  let hash = 7;
  for (const char of `${barber}${date}${Math.floor(toMinutes(time) / 60)}`) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  }
  return ((hash ^ (hash >>> 15)) >>> 0) % 100 < 42;
}

// Reads a slot from arguments a model wrote; null for anything the shop does not offer.
export function parseSlot(args: Record<string, unknown>): Slot | null {
  const { date, time, barber, service } = args;
  const known = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
    && TIMES.includes(time as string)
    && BARBERS.includes(barber as Barber)
    && Object.hasOwn(SERVICES, String(service));
  return known ? { date, time, barber, service } as Slot : null;
}

export function isFree(slot: Slot, bookings: Booking[], now: Date): boolean {
  const start = toMinutes(slot.time);
  const end = start + SERVICES[slot.service].minutes;
  if (end > CLOSES || !openDays(now).includes(slot.date) || new Date(`${slot.date}T${slot.time}`) <= now) {
    return false;
  }
  for (let at = start; at < end; at += STEP) {
    if (takenByRegulars(slot.date, slot.barber, toTime(at))) {
      return false;
    }
  }
  return !bookings.some((booking) => {
    const from = toMinutes(booking.time);
    return booking.date === slot.date && booking.barber === slot.barber
      && from < end && start < from + SERVICES[booking.service].minutes;
  });
}

// The visitor's own booking that comes up first.
export const nextBooking = (bookings: Booking[], now: Date): Booking | undefined => bookings
  .filter(({ other, date, time }) => !other && new Date(`${date}T${time}`) > now)
  .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0];

export interface SlotQuery { service: Service; date?: string; barber?: Barber; after?: string; before?: string }

export function findSlots(query: SlotQuery, bookings: Booking[], now: Date): Slot[] {
  const { service, date, barber, after = '00:00', before = '24:00' } = query;
  return openDays(now)
    .filter((day) => !date || day === date)
    .flatMap((day) => TIMES.filter((time) => time >= after && time < before)
      .flatMap((time) => BARBERS.filter((name) => !barber || name === barber)
        .map((name) => ({ date: day, time, barber: name, service }))))
    .filter((slot) => isFree(slot, bookings, now))
    .slice(0, 8);
}
