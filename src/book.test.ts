import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findSlots, isFree, isoDate, nextBooking, openDays, parseSlot } from './book.ts';

const wednesday = new Date(2026, 11, 23, 12, 10);

test('lists six open days, without Sunday, and drops today once it is over', () => {
  const days = openDays(wednesday);
  assert.equal(days.length, 6);
  assert.equal(days[0], '2026-12-23');
  assert.ok(!days.includes('2026-12-27'));
  assert.equal(openDays(new Date(2026, 11, 23, 18, 45))[0], '2026-12-24');
  assert.equal(isoDate(new Date(2026, 11, 23, 0, 5)), '2026-12-23');
});

test('refuses arguments the shop does not offer', () => {
  const good = { date: '2026-12-24', time: '14:30', barber: 'sami', service: 'fade' };
  assert.deepEqual(parseSlot({ ...good, extra: true }), good);
  for (const bad of [{ time: '14:15' }, { barber: 'bob' }, { service: 'toString' }, { date: 'tomorrow' }, { time: 9 }]) {
    assert.equal(parseSlot({ ...good, ...bad }), null);
  }
});

test('never offers a slot that is past, overlapping or runs past closing', () => {
  const slots = findSlots({ service: 'fade' }, [], wednesday);
  assert.ok(slots.length > 0);
  assert.ok(slots.every((slot) => new Date(`${slot.date}T${slot.time}`) > wednesday));
  const [first] = slots;
  assert.equal(isFree(first, [first], wednesday), false);
  const halfLater = { ...first, time: first.time.replace(':00', ':30'), service: 'cut' as const };
  assert.equal(isFree(halfLater, [first], wednesday), false);
  assert.equal(isFree({ ...first, time: '18:30' }, [], wednesday), false);
});

test('keeps to the day, barber and hours asked for', () => {
  const slots = findSlots({ service: 'cut', barber: 'dayo', after: '15:00', before: '18:00' }, [], wednesday);
  assert.ok(slots.length > 0);
  assert.ok(slots.every((slot) => slot.barber === 'dayo' && slot.time >= '15:00' && slot.time < '18:00'));
});

test('finds the visitor’s next booking, not a past one or someone else’s', () => {
  const at = (date: string, time: string, other = false) =>
    ({ date, time, barber: 'dayo' as const, service: 'cut' as const, ...(other && { other }) });
  const next = at('2026-12-24', '11:00');
  const all = [at('2026-12-26', '10:00'), at('2026-12-24', '16:00'), next, at('2026-12-23', '12:00'), at('2026-12-23', '15:00', true)];
  assert.equal(nextBooking(all, wednesday), next);
  assert.equal(nextBooking([], wednesday), undefined);
});
