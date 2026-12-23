// Bookings made on this page, kept in the browser.
// shortcut: bookings live in this browser only, move them behind an MCP server for a real shop

import { useSyncExternalStore } from 'react';
import { isFree, parseSlot } from './book.ts';
import type { Booking, Slot } from './book.ts';

const KEY = 'grade-one:bookings';
const listeners = new Set<() => void>();

function read(): Booking[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved)
      ? saved.flatMap((entry) => {
        const slot = parseSlot(entry ?? {});
        return slot ? [entry.other === true ? { ...slot, other: true } : slot] : [];
      })
      : [];
  } catch {
    return [];
  }
}

let bookings = read();

function write(next: Booking[]) {
  bookings = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage is full or blocked: the booking still holds until the page closes.
  }
  listeners.forEach((listener) => listener());
}

addEventListener('storage', (event) => {
  if (event.key === KEY) {
    bookings = read();
    listeners.forEach((listener) => listener());
  }
});

export const currentBookings = () => bookings;

const sameSlot = (a: Slot, b: Slot) => a.date === b.date && a.time === b.time && a.barber === b.barber;

export function book(slot: Booking) {
  if (!isFree(slot, bookings, new Date())) {
    throw new Error('Someone else took that time a moment ago. Nothing was booked.');
  }
  write([...bookings, slot]);
}

export const cancel = (slot: Slot) => write(bookings.filter((booking) => !sameSlot(booking, slot)));

export const useBookings = () => useSyncExternalStore((listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
}, currentBookings);
