// What the visitor's AI can do here: read the book, and ask to write in it. Writing always waits for the visitor.

import type { ApprovalPolicy, ToolSource } from '@tensorpass/aiconnect';
import { BARBERS, findSlots, isFree, openDays, parseSlot, SERVICES, TIMES } from './book.ts';
import type { Service, SlotQuery } from './book.ts';
import { book, currentBookings } from './bookings.ts';
import { copy, dayLabel } from './copy.ts';
import type { Lang } from './copy.ts';

const barber = { type: 'string', enum: BARBERS };
const service = { type: 'string', enum: Object.keys(SERVICES) };
const date = { type: 'string', description: 'YYYY-MM-DD' };
const hour = { type: 'string', pattern: '^\\d{2}:\\d{2}$' };

export const tools: ToolSource = {
  listTools: async () => [
    {
      name: 'find_slots',
      title: 'Check the book',
      description: 'Lists up to 8 free slots, earliest first, and the time now. Leave out what the visitor did not say.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          service, date, barber,
          after: { ...hour, description: 'Earliest start, HH:MM' },
          before: { ...hour, description: 'Slots start before this, HH:MM' },
        },
        required: ['service'],
      },
    },
    {
      name: 'book_slot',
      title: 'Book a slot',
      description: 'Proposes one free slot. The page asks the visitor to confirm before it is booked.',
      inputSchema: {
        type: 'object',
        properties: { service, date, barber, time: { type: 'string', enum: TIMES } },
        required: ['service', 'date', 'barber', 'time'],
      },
    },
  ],
  callTool: async (name, args) => {
    if (name === 'find_slots') {
      if (!Object.hasOwn(SERVICES, String(args.service))) {
        throw new Error(`Unknown service. Use one of: ${Object.keys(SERVICES).join(', ')}.`);
      }
      const now = new Date();
      const slots = findSlots(args as unknown as SlotQuery, currentBookings(), now);
      return JSON.stringify({ now: now.toTimeString().slice(0, 5), slots });
    }
    const slot = name === 'book_slot' ? parseSlot(args) : null;
    if (!slot) {
      throw new Error('The shop does not offer that.');
    }
    book(slot);
    return JSON.stringify({ booked: slot });
  },
};

// A slot the shop cannot give is refused before the visitor sees it, so the page never asks them to confirm one.
export const approval = (timeoutMs: number): ApprovalPolicy => ({
  timeoutMs,
  rules: [
    {
      tool: 'book_slot',
      effect: 'deny',
      when: (args) => {
        const slot = parseSlot(args);
        return !slot || !isFree(slot, currentBookings(), new Date());
      },
    },
    { tool: 'book_slot', effect: 'ask' },
  ],
});

export const systemPrompt = (lang: Lang, now: Date) => `You run the front desk of Grade One, a barbershop.
Open 10:00 to 19:00, closed on Sundays. The days you can book: ${openDays(now)
    .map((day) => `${dayLabel(day, lang)} = ${day}`).join('; ')}.
Barbers: ${BARBERS.map((id) => `${id} (${copy[lang].barbers[id]})`).join(', ')}. Services: ${Object.entries(SERVICES)
    .map(([id, { minutes, price }]) => `${id} (${copy[lang].services[id as Service]}, ${minutes} min, $${price})`).join(', ')}. Visitors pay at the shop.
Always call find_slots before you name a time. When a free slot fits what the visitor asked, call book_slot for the
best one straight away: the page shows it in a panel and the visitor confirms there, so write nothing before
the call and do not ask them to confirm in text. If they named no service, ask which one. If the slot is no longer free, call find_slots again and offer another time.
If the visitor declines, do not call it again: say you left it, and ask what other time or barber would suit them.
Never say a slot is booked unless book_slot returned "booked".
Answer in ${lang === 'ar' ? 'Arabic' : 'English'}, in one or two short, friendly sentences, with no markdown.
In what you write, use the names in brackets and days like "${dayLabel(openDays(now)[1], lang)}", never the ids or YYYY-MM-DD dates.`;
