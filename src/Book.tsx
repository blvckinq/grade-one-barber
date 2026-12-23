// One day at the shop: a photo row per barber with the times still free. Modelled on Open's class schedule.

import { BARBERS, findSlots, isFree, SERVICES, TIMES } from './book.ts';
import type { Barber, Booking, Service, Slot } from './book.ts';
import { cancel, useBookings } from './bookings.ts';
import type { copy } from './copy.ts';

const PHOTOS: Record<Barber, string> = {
  sami: '1669568921948-f0346e0ee73e',
  dayo: '1686671805337-7d8aa64b965f',
  luca: '1585581905588-9e91f63bdd47',
};
const photo = (barber: Barber, width: number) =>
  `https://images.unsplash.com/photo-${PHOTOS[barber]}?auto=format&fit=crop&q=75&w=${width}`;

export function Photo({ barber, alt }: { barber: Barber; alt: string }) {
  return (
    <img
      className="photo"
      src={photo(barber, 1200)}
      srcSet={[600, 900, 1200, 1800].map((width) => `${photo(barber, width)} ${width}w`).join(', ')}
      sizes="(max-width: 48rem) 100vw, 50vw"
      alt={alt}
    />
  );
}

export function confirmCancel(t: typeof copy.en, booking: Slot) {
  if (!confirm(t.cancelSure(booking.time))) {
    return false;
  }
  cancel(booking);
  return true;
}

interface BookProps {
  t: typeof copy.en;
  day: string;
  service: Service;
  onDay: (day: string) => void;
  onPick: (slot: Slot) => void;
}

export function Book({ t, day, service, onDay, onPick }: BookProps) {
  const bookings = useBookings();
  const now = new Date();
  return BARBERS.map((barber) => {
    const slots = TIMES.map((time): Slot => ({ date: day, time, barber, service })).filter((slot) => isFree(slot, bookings, now));
    const mine = bookings.filter((booking: Booking) => !booking.other && booking.date === day && booking.barber === barber);
    const next = slots.length ? undefined : findSlots({ service, barber }, bookings, now)[0];
    return (
      <section key={barber} className="row" aria-labelledby={`barber-${barber}`}>
        <Photo barber={barber} alt={t.photoAlt[barber]} />
        <div className="panel">
          <img className="wash" src={photo(barber, 80)} alt="" />
          <h2 id={`barber-${barber}`}>{t.barbers[barber]}</h2>
          <p className="meta">
            {t.services[service]}{t.comma} {t.minutes(SERVICES[service].minutes)}{t.comma} <bdi>${SERVICES[service].price}</bdi>
          </p>
          {mine.map((booking) => (
            <p key={booking.time} className="mine">
              {t.yours(t.services[booking.service], booking.time)}
              <button type="button" className="text" onClick={() => confirmCancel(t, booking)}>{t.cancel}</button>
            </p>
          ))}
          <div className="times">
            {slots.map((slot) => (
              <button key={slot.time} type="button" className="pill" aria-label={t.pick(t.barbers[barber], slot.time)}
                onClick={() => onPick(slot)}>
                <bdi>{slot.time}</bdi>
              </button>
            ))}
            {slots.length === 0 && <p>{t.full(t.barbers[barber])}</p>}
            {next && <button type="button" className="pill" onClick={() => onDay(next.date)}>{t.nextDay}</button>}
          </div>
        </div>
      </section>
    );
  });
}
