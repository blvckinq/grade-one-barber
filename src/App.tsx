import { isToolError } from '@tensorpass/aiconnect';
import { useAiChat, useAiConnect } from '@tensorpass/aiconnect-react';
import type { ToolActivity } from '@tensorpass/aiconnect-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Book, confirmCancel } from './Book.tsx';
import { findSlots, nextBooking, openDays, parseSlot, SERVICES } from './book.ts';
import type { Service, Slot } from './book.ts';
import { book, currentBookings, useBookings } from './bookings.ts';
import { copy, dayLabel, dayParts, dayTitle } from './copy.ts';
import type { Lang } from './copy.ts';
import type { Demo } from './demoWallet.ts';
import { Slip } from './Slip.tsx';
import type { SlipState } from './Slip.tsx';
import { approval, systemPrompt, tools } from './tools.ts';

const link = (lang: Lang, demo: Demo | null) => {
  const query = new URLSearchParams({ ...(lang === 'ar' && { lang }), ...(demo && { demo }) }).toString();
  return query ? `?${query}` : location.pathname;
};

function slipState({ approval: asked, result }: ToolActivity): SlipState | null {
  switch (asked?.status) {
    case 'pending': return 'pending';
    case 'declined': return 'declined';
    case 'expired': return 'expired';
    case 'approved':
      if (result === null) {
        return 'booking';
      }
      return isToolError(result) ? 'failed' : 'booked';
    default: return null;
  }
}

function useDarkMode() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem('grade-one:theme');
    return saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  });
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    // The connect window follows its own attribute.
    document.documentElement.dataset.aicTheme = dark ? 'dark' : 'light';
  }, [dark]);
  const toggle = () => {
    localStorage.setItem('grade-one:theme', dark ? 'light' : 'dark');
    setDark(!dark);
  };
  return { dark, toggle };
}

export function App({ lang, demo }: { lang: Lang; demo: Demo | null }) {
  const t = copy[lang];
  const { dark, toggle } = useDarkMode();
  const { openPicker } = useAiConnect();
  const holdMs = demo === 'slow' ? 8_000 : 10 * 60_000;
  const [chatOptions] = useState(() => ({
    system: systemPrompt(lang, new Date()), tools, approval: approval(holdMs),
  }));
  const chat = useAiChat(chatOptions);
  const next = nextBooking(useBookings(), new Date());
  const [text, setText] = useState('');
  const [day, setDay] = useState(() => openDays(new Date())[0]);
  const [waiting, setWaiting] = useState<string | null>(null);
  const [service, setService] = useState<Service>('cut');
  // The reply shows once the visitor asks on this visit: a conversation restored after a reload stays out of the way.
  const [openId, setOpenId] = useState<string | null>(null);
  const [showReply, setShowReply] = useState(false);
  // A time the visitor tapped, which they book themselves: no AI takes part.
  const [picked, setPicked] = useState<{ slot: Slot; state: SlipState } | null>(null);
  const opening = useRef<number>(undefined);

  const turn = chat.turns.at(-1);
  const activity = turn?.stopped ? undefined : turn?.tools.findLast((tool) => slipState(tool) !== null);
  const slot = activity ? parseSlot(activity.call.arguments) : null;
  const slip = activity && slot ? { id: activity.call.id, slot, state: slipState(activity)!, decide: activity.decide } : null;

  // Models often announce a proposal before they make it. Only what they say after their last step shows, once it is
  // complete, so the reply never contradicts what the visitor then decided.
  const steps = turn?.tools.length ?? 0;
  const [saidBefore, setSaidBefore] = useState(0);
  useEffect(() => setSaidBefore(turn?.answer.length ?? 0), [chat.turns.length, steps]);
  const answer = chat.busy || !turn ? '' : turn.answer.slice(saidBefore).trim() || (slip ? '' : turn.answer);

  const ask = (question: string) => {
    clearTimeout(opening.current);
    if (!question.trim()) {
      return;
    }
    if (!chat.answering) {
      setWaiting(question);
      openPicker();
      return;
    }
    setText('');
    setShowReply(true);
    void chat.send(question);
  };

  // A question asked before the visitor connected goes out once their AI is there.
  const { answering, send } = chat;
  useEffect(() => {
    if (answering && waiting) {
      setWaiting(null);
      setText('');
      setShowReply(true);
      void send(waiting);
    }
  }, [answering, waiting, send]);

  // The demo asks its first question itself, left in the box long enough to read, unless the visitor acts first.
  useEffect(() => {
    if (!demo || !answering) {
      return;
    }
    const [question] = t.examples;
    setText(question);
    opening.current = window.setTimeout(() => {
      setText('');
      setShowReply(true);
      void send(question);
    }, 1800);
    return () => clearTimeout(opening.current);
  }, [answering]);

  // A new proposal opens its panel, and the page behind turns to its day. One restored after a reload stays closed.
  const slipId = slip?.id;
  const slipDate = slip?.slot.date;
  const slipService = slip?.slot.service;
  const pending = slip?.state === 'pending';
  useEffect(() => {
    if (pending && slipId && slipDate && slipService) {
      setOpenId(slipId);
      setDay(slipDate);
      setService(slipService);
    }
  }, [pending, slipId, slipDate, slipService]);

  const pickSlot = (slot: Slot) => {
    clearTimeout(opening.current);
    setText('');
    setDay(slot.date);
    setPicked({ slot, state: 'pending' });
  };
  const bookPicked = (slot: Slot) => {
    try {
      book(slot);
      setPicked({ slot, state: 'booked' });
    } catch {
      setPicked({ slot, state: 'failed' });
    }
  };
  const pickNext = ({ barber, service }: Slot) => {
    const [free] = findSlots({ barber, service }, currentBookings(), new Date());
    if (free) {
      pickSlot(free);
    } else {
      setPicked(null);
    }
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    ask(text);
  };

  const canStop = chat.busy && !pending;
  const checking = turn?.tools.some((tool) => tool.call.name === 'find_slots' && tool.result === null);
  const closed = slip !== null && (slip.id !== openId || slip.state === 'declined');
  const outcome = closed && !chat.busy && !answer ? t.slip[slip.state] : null;
  const replying = showReply && (canStop || answer !== '' || outcome !== null || chat.error !== null);

  return (
    <>
      <header>
        <p className="wordmark" lang="en" dir="ltr">Grade One</p>
        <nav className="days" aria-label={t.days}>
          {openDays(new Date()).map((date) => {
            const { weekday, number } = dayParts(date, lang);
            return (
              <button key={date} type="button" aria-pressed={date === day} aria-label={dayLabel(date, lang)}
                onClick={() => setDay(date)}>
                <span>{weekday}</span><span>{number}</span>
              </button>
            );
          })}
        </nav>
        <div className="tools">
          <a href={link(lang, demo ? null : 'ok')}>{demo ? t.live : t.watch}</a>
          <a href={link(lang === 'ar' ? 'en' : 'ar', demo)} lang={lang === 'ar' ? 'en' : 'ar'}>{t.otherLang}</a>
          <button type="button" className="icon" aria-pressed={dark} aria-label={t.dark} onClick={toggle}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              {dark
                ? <><circle cx="10" cy="10" r="3.4" /><path d="M10 1.8v1.8M10 16.4v1.8M1.8 10h1.8M16.4 10h1.8M4.2 4.2l1.3 1.3M14.5 14.5l1.3 1.3M4.2 15.8l1.3-1.3M14.5 5.5l1.3-1.3" /></>
                : <path d="M16.8 11.9A7.2 7.2 0 1 1 8.1 3.2a5.7 5.7 0 0 0 8.7 8.7z" />}
            </svg>
          </button>
        </div>
      </header>

      <main>
        {next && (
          <p className="next">
            {t.next} <a href={`#barber-${next.barber}`} onClick={() => setDay(next.date)}>
              {t.nextAt(dayLabel(next.date, lang), next.time, t.barbers[next.barber])}
            </a>
          </p>
        )}
        <div className="heading">
          <h1>{dayTitle(day, lang)}</h1>
          <p>{t.intro}</p>
        </div>
        <div className="services" role="group" aria-label={t.prices}>
          {(Object.keys(SERVICES) as Service[]).map((id) => (
            <button key={id} type="button" className="pill" aria-pressed={id === service} onClick={() => setService(id)}>
              {t.services[id]} <bdi>${SERVICES[id].price}</bdi>
            </button>
          ))}
        </div>
        <Book t={t} day={day} service={service} onDay={setDay} onPick={pickSlot} />
      </main>

      <footer><p>{demo ? t.footerDemo : t.footer}</p></footer>

      <section className="dock" aria-label={t.askLabel}>
        <div className="reply" aria-live="polite" aria-busy={canStop}>
          {replying && turn && (
            <>
              <button type="button" className="icon" aria-label={t.close} onClick={() => setShowReply(false)}>
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg>
              </button>
              {answer && <p dir="auto">{answer}</p>}
              {outcome && <p>{outcome[1] || outcome[0]}</p>}
              {canStop && <p className="progress">{checking ? t.checking : t.thinking}</p>}
              {chat.error && <p className="error">{chat.error}</p>}
            </>
          )}
        </div>
        {!text && !replying && !chat.busy && (
          <ul className="examples">
            {t.examples.map((example) => (
              <li key={example}><button type="button" onClick={() => ask(example)}>{example}</button></li>
            ))}
          </ul>
        )}
        {!demo && (chat.free?.session || !chat.answering) && (
          <p className="source">
            {chat.free?.session && t.free(chat.free.left)}
            {!chat.answering && <>{t.connectHint} <button type="button" className="text" onClick={openPicker}>{t.connect}</button></>}
          </p>
        )}
        <form onSubmit={submit}>
          <input
            value={text}
            onChange={(event) => {
              clearTimeout(opening.current);
              setText(event.target.value);
            }}
            aria-label={t.askLabel}
            placeholder={t.askLabel}
            autoComplete="off"
            enterKeyHint="send"
            dir={text ? 'auto' : undefined}
          />
          {canStop
            ? (
              <button key="stop" type="button" className="send" aria-label={t.stop} onClick={chat.stop}>
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 6h8v8H6z" /></svg>
              </button>
            )
            : (
              <button key="ask" type="submit" className="send" aria-label={t.ask}>
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16V4M5 9l5-5 5 5" /></svg>
              </button>
            )}
        </form>
      </section>

      {/* A proposal that arrives meanwhile waits, so the panel never changes under the visitor's finger. */}
      {picked && (
        <Slip
          key={`${picked.slot.barber} ${picked.slot.date} ${picked.slot.time}`}
          t={t}
          day={dayLabel(picked.slot.date, lang)}
          slot={picked.slot}
          state={picked.state}
          decide={(answer) => (answer === 'approve' ? bookPicked(picked.slot) : setPicked(null))}
          onAnother={() => pickNext(picked.slot)}
          onCancel={() => confirmCancel(t, picked.slot) && setPicked(null)}
          onClose={() => setPicked(null)}
        />
      )}
      {!picked && slip && slip.id === openId && slip.state !== 'declined' && (
        <Slip
          key={slip.id}
          t={t}
          day={dayLabel(slip.slot.date, lang)}
          slot={slip.slot}
          state={slip.state}
          decide={slip.decide}
          holdMs={holdMs}
          prompt={demo ? t.yourTurn : undefined}
          onAnother={() => {
            setOpenId(null);
            ask(t.anotherAsk(t.services[slip.slot.service], t.barbers[slip.slot.barber]));
          }}
          onCancel={() => confirmCancel(t, slip.slot) && setOpenId(null)}
          onClose={() => setOpenId(null)}
        />
      )}
    </>
  );
}
