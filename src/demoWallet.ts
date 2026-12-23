// A scripted stand-in for the visitor's AI, so anyone can walk through each state without an account. It speaks the
// wallet's own interface, so the page, the SDK and the approval step run exactly as they do with a real one.
// `taken` lets someone else book the slot while the visitor decides.

import type { ChatResponse, ToolCall, WalletChatParams, WalletProvider } from '@tensorpass/aiconnect';
import { isToolError } from '@tensorpass/aiconnect';
import { BARBERS, openDays, SERVICES } from './book.ts';
import type { Service, Slot } from './book.ts';
import { book } from './bookings.ts';
import { copy, dayLabel } from './copy.ts';
import type { Lang } from './copy.ts';

export type Demo = 'ok' | 'taken' | 'slow';

const LINK = { connected: true, providerName: 'Demo', model: 'script' };
const LINES = {
  en: { booked: 'You’re booked.', declined: 'No problem, I left it. Want another time?',
    lost: 'That one’s gone. Want me to look again?', none: 'Nothing is free then. Try another day?' },
  ar: { booked: 'تم حجز موعدك.', declined: 'لا مشكلة، تركته. هل تريد وقتًا آخر؟',
    lost: 'لم يعد هذا الموعد متاحًا. هل أبحث مجددًا؟', none: 'لا يوجد موعد متاح حينها. هل نجرب يومًا آخر؟' },
};

// Finds what the question names: a service, a barber, a day and a time, in the page's language.
function readQuestion(text: string, lang: Lang) {
  const { services, barbers } = copy[lang];
  const said = text.toLowerCase();
  const names = (label: string) => said.includes(label.toLowerCase());
  const days = openDays(new Date());
  const service = (Object.keys(SERVICES) as Service[]).toReversed().find((id) => names(services[id])) ?? 'cut';
  const time = /\d{2}:\d{2}/.exec(text)?.[0];
  const later = /after 4|الرابعة/.test(said);
  return {
    service,
    barber: BARBERS.find((id) => names(barbers[id])),
    date: days.find((day) => names(dayLabel(day, lang))) ?? (/tomorrow|غد/.test(said) ? days[1] : undefined),
    after: time ?? (later ? '16:00' : undefined),
  };
}

const wait = (ms: number, signal?: AbortSignal) => new Promise<void>((resolve, reject) => {
  const timer = setTimeout(resolve, ms);
  signal?.addEventListener('abort', () => { clearTimeout(timer); reject(signal.reason); }, { once: true });
});

export function demoWallet(demo: Demo, lang: Lang): WalletProvider {
  let calls = 0;
  const call = (name: string, args: object): ToolCall =>
    ({ id: `demo-${Date.now()}-${calls += 1}`, name, arguments: args as Record<string, unknown> });

  function next({ messages }: WalletChatParams): { text?: string; call?: ToolCall } {
    const last = messages.at(-1)!;
    const lines = LINES[lang];
    // The SDK's guards wrap a tool's result in a tag of their own before the model reads it.
    const content = String(last.content).replace(/^<tool-result-\w+>\n|\n<\/tool-result-\w+>$/g, '');
    if (last.role !== 'tool') {
      return { call: call('find_slots', readQuestion(content, lang)) };
    }
    if (last.name === 'find_slots') {
      const [slot] = (JSON.parse(content) as { slots: Slot[] }).slots;
      if (!slot) {
        return { text: lines.none };
      }
      if (demo === 'taken') {
        setTimeout(() => book({ ...slot, other: true }), 1500);
      }
      return { call: call('book_slot', slot) };
    }
    if (!isToolError(content)) {
      return { text: lines.booked };
    }
    return { text: content.includes('declined') ? lines.declined : lines.lost };
  }

  return {
    isAIWallet: true,
    onLink: () => () => {},
    request: async (method, params, onEvent, signal) => {
      if (method !== 'chat') {
        return LINK;
      }
      await wait(700, signal);
      const { text = '', call: toolCall } = next(params as WalletChatParams);
      onEvent?.({ kind: 'start', providerName: LINK.providerName, model: LINK.model });
      for (const word of text.split(/(?<= )/)) {
        onEvent?.({ kind: 'text', delta: word });
        await wait(40, signal);
      }
      return {
        message: { role: 'assistant', content: text, ...(toolCall && { toolCalls: [toolCall] }) },
        finishReason: toolCall ? 'toolCalls' : 'stop',
        model: LINK.model,
      } satisfies ChatResponse;
    },
  };
}
