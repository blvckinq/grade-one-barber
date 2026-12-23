// The slot the AI proposes or the visitor tapped, and their decision on it, in a panel that keeps the barber's photo in view.

import type { ApprovalAnswer } from '@tensorpass/aiconnect';
import { useEffect, useRef, useState } from 'react';
import { Photo } from './Book.tsx';
import { SERVICES } from './book.ts';
import type { Slot } from './book.ts';
import type { copy } from './copy.ts';

export type SlipState = 'pending' | 'booking' | 'booked' | 'declined' | 'expired' | 'failed';

interface SlipProps {
  t: typeof copy.en;
  day: string;
  slot: Slot;
  state: SlipState;
  decide?: (answer: ApprovalAnswer) => void;
  // How long a proposal waits for the visitor. A time they tapped has no limit.
  holdMs?: number;
  // Tells the visitor the demo waits for them.
  prompt?: string;
  onAnother: () => void;
  onCancel: () => void;
  onClose: () => void;
}

export function Slip({ t, day, slot, state, decide, holdMs, prompt, onAnother, onCancel, onClose }: SlipProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [until] = useState(() => new Date(Date.now() + (holdMs ?? 0)).toTimeString().slice(0, 5));
  const [status, note] = t.slip[state];
  const { minutes, price } = SERVICES[slot.service];

  useEffect(() => {
    const dialog = dialogRef.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  // Focus goes to the title, never to the button: an Enter still on its way from the ask box must not book anything.
  useEffect(() => titleRef.current?.focus(), [state]);

  return (
    <dialog
      ref={dialogRef}
      className="slip"
      data-state={state}
      aria-labelledby="slip-status slip-title"
      onCancel={(event) => {
        event.preventDefault();
        if (state === 'pending') {
          decide?.('decline');
        } else if (state !== 'booking') {
          onClose();
        }
      }}
    >
      <Photo barber={slot.barber} alt="" />
      <div className="slip-body">
        <p id="slip-status" className="status" role="status">{status}</p>
        <h2 id="slip-title" ref={titleRef} tabIndex={-1}>
          <bdi>{slot.time}</bdi>
          <span>{day}</span>
        </h2>
        <dl>
          <div><dt>{t.labels.service}</dt><dd>{t.services[slot.service]}{t.comma} {t.minutes(minutes)}</dd></div>
          <div><dt>{t.labels.barber}</dt><dd>{t.barbers[slot.barber]}</dd></div>
          <div><dt>{t.labels.price}</dt><dd>{t.pay(price)}</dd></div>
        </dl>
        {note && <p className="note">{note}</p>}
        {state === 'pending' && (
          <div className="actions">
            {prompt && <p className="prompt">{prompt}</p>}
            <button type="button" className="pill solid" onClick={() => decide?.('approve')}>{t.confirm}</button>
            <button type="button" className="pill" onClick={() => decide?.('decline')}>{t.decline}</button>
            {holdMs && <p>{t.heldUntil(until)}</p>}
          </div>
        )}
        {state === 'booked' && (
          <div className="actions">
            <button type="button" className="pill solid" onClick={onClose}>{t.done}</button>
            <button type="button" className="pill" onClick={onCancel}>{t.cancel}</button>
          </div>
        )}
        {(state === 'failed' || state === 'expired') && (
          <div className="actions">
            <button type="button" className="pill solid" onClick={onAnother}>{t.another}</button>
            <button type="button" className="pill" onClick={onClose}>{t.close}</button>
          </div>
        )}
      </div>
    </dialog>
  );
}
