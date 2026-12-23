// Every word on the page, in English and Arabic.

import type { Barber, Service } from './book.ts';

export type Lang = 'en' | 'ar';

const en = {
  dir: 'ltr' as 'ltr' | 'rtl',
  otherLang: 'العربية',
  dark: 'Dark mode',
  photoAlt: {
    sami: 'Trimmer lining up the edge of a short fade',
    dayo: 'A barber shapes a client’s hairline in the chair',
    luca: 'A barber in a black cap works with clippers over a comb',
  } as Record<Barber, string>,
  days: 'Choose a day',
  intro: 'Pick a time, or ask your AI to find one. Nothing is booked until you confirm it.',
  askLabel: 'What do you need, and when?',
  ask: 'Ask',
  stop: 'Stop',
  examples: ['A fade tomorrow after 4', 'Beard trim with Dayo', 'The next free cut'],
  connectHint: 'Uses your own ChatGPT, Claude or Gemini.',
  connect: 'Connect your AI',
  free: (left: number | null) => (left === null ? 'A few free answers, no sign in needed.' : `Free answers left: ${left}`),
  checking: 'Checking the book…',
  thinking: 'One moment…',
  prices: 'Choose a service',
  comma: ',',
  minutes: (count: number) => `${count} min`,
  full: (barber: string) => `${barber} is fully booked on this day.`,
  nextDay: 'Go to the next free day',
  pick: (barber: string, time: string) => `Book ${barber} at ${time}`,
  labels: { service: 'Service', barber: 'Barber', price: 'Price' },
  next: 'Your next booking',
  nextAt: (day: string, time: string, barber: string) => `${day}, ${time} with ${barber}`,
  yours: (service: string, time: string) => `Your booking: ${service}, ${time}`,
  pay: (price: number) => `$${price}, paid at the shop`,
  cancel: 'Cancel booking',
  done: 'Done',
  close: 'Close',
  cancelSure: (time: string) => `Cancel your ${time} booking?`,
  confirm: 'Book it',
  decline: 'Not this one',
  heldUntil: (time: string) => `Held for you until ${time}.`,
  slip: {
    pending: ['Not booked yet', ''],
    booking: ['Booking…', ''],
    booked: ['Confirmed', ''],
    declined: ['Not booked', 'Nothing was booked.'],
    expired: ['Time ran out', 'We let the slot go, so nothing was booked. Ask again to see if it’s still free.'],
    failed: ['Just taken', 'Someone else got this slot first, so nothing was booked.'],
  },
  another: 'Find the next free slot',
  anotherAsk: (service: string, barber: string) => `Find the next free slot: ${service} with ${barber}`,
  footer: 'A design concept built with TensorPass AI Connect. Bookings aren’t real.',
  footerDemo: 'A design concept built with TensorPass AI Connect. Bookings aren’t real, and this demo’s answers are scripted.',
  yourTurn: 'Your turn. The demo won’t book for you.',
  watch: 'Watch a demo',
  live: 'Leave demo',
  barbers: { sami: 'Sami', dayo: 'Dayo', luca: 'Luca' } as Record<Barber, string>,
  services: { cut: 'Cut', fade: 'Fade', beard: 'Beard trim', cut_and_beard: 'Cut and beard' } as Record<Service, string>,
};

const ar: typeof en = {
  dir: 'rtl',
  otherLang: 'English',
  dark: 'الوضع الداكن',
  photoAlt: {
    sami: 'ماكينة تحدد حافة تدريج قصير',
    dayo: 'حلاق يحدد خط شعر زبون على الكرسي',
    luca: 'حلاق بقبعة سوداء يعمل بالماكينة فوق المشط',
  },
  days: 'اختر يومًا',
  intro: 'اختر وقتًا، أو اطلب من ذكائك الاصطناعي أن يجد لك موعدًا. لا يُحجز شيء قبل أن تؤكده.',
  askLabel: 'ماذا تحتاج، ومتى؟',
  ask: 'اسأل',
  stop: 'إيقاف',
  examples: ['تدريج غدًا بعد الرابعة', 'تشذيب اللحية مع دايو', 'أقرب موعد لقص الشعر'],
  connectHint: 'يستخدم حسابك في ChatGPT أو Claude أو Gemini.',
  connect: 'اربط ذكاءك الاصطناعي',
  free: (left) => (left === null ? 'بضع إجابات مجانية، دون تسجيل دخول.' : `الإجابات المجانية المتبقية: ${left}`),
  checking: 'نراجع دفتر المواعيد…',
  thinking: 'لحظة من فضلك…',
  prices: 'اختر خدمة',
  comma: '،',
  minutes: (count) => `${count} دقيقة`,
  full: (barber) => `لا مواعيد متاحة مع ${barber} في هذا اليوم.`,
  nextDay: 'انتقل إلى أقرب يوم متاح',
  pick: (barber, time) => `احجز مع ${barber} الساعة ${time}`,
  labels: { service: 'الخدمة', barber: 'الحلاق', price: 'السعر' },
  next: 'حجزك القادم',
  nextAt: (day, time, barber) => `${day}، ${time} مع ${barber}`,
  yours: (service, time) => `حجزك: ${service}، ${time}`,
  pay: (price) => `\u2066$${price}\u2069 تُدفع في المحل`,
  cancel: 'إلغاء الحجز',
  done: 'تم',
  close: 'إغلاق',
  cancelSure: (time) => `هل تريد إلغاء حجزك الساعة ${time}؟`,
  confirm: 'أكّد الحجز',
  decline: 'ليس هذا الموعد',
  heldUntil: (time) => `محفوظ لك حتى ${time}.`,
  slip: {
    pending: ['لم يُحجز بعد', ''],
    booking: ['جارٍ الحجز…', ''],
    booked: ['تم التأكيد', ''],
    declined: ['لم يُحجز', 'لم يُحجز أي شيء.'],
    expired: ['انتهت المهلة', 'لم يُحجز أي شيء. اسأل مجددًا لنرى إن كان الموعد ما زال متاحًا.'],
    failed: ['حُجز قبل لحظات', 'سبقك شخص آخر إلى هذا الموعد، فلم يُحجز أي شيء.'],
  },
  another: 'ابحث عن أقرب موعد متاح',
  anotherAsk: (service, barber) => `ابحث عن أقرب موعد متاح: ${service} مع ${barber}`,
  footer: 'تصميم تجريبي مبني على TensorPass AI Connect. الحجوزات ليست حقيقية.',
  footerDemo: 'تصميم تجريبي مبني على TensorPass AI Connect. الحجوزات ليست حقيقية، وإجابات هذا العرض مُعدّة مسبقًا.',
  yourTurn: 'دورك الآن. لن يحجز العرض نيابةً عنك.',
  watch: 'شاهد عرضًا',
  live: 'إنهاء العرض',
  barbers: { sami: 'سامي', dayo: 'دايو', luca: 'لوكا' },
  services: { cut: 'قص الشعر', fade: 'تدريج', beard: 'تشذيب اللحية', cut_and_beard: 'شعر ولحية' },
};

export const copy = { en, ar };

// Both languages use the digits 0 to 9, so a time reads the same in the rows, the panel and the answer.
const format = (date: string, lang: Lang, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00`).toLocaleDateString(lang === 'ar' ? 'ar-u-nu-latn' : 'en-GB', options);
export const dayLabel = (date: string, lang: Lang) =>
  format(date, lang, { weekday: 'short', day: 'numeric', month: 'short' });
export const dayTitle = (date: string, lang: Lang) =>
  format(date, lang, { weekday: 'long', day: 'numeric', month: 'long' });
export const dayParts = (date: string, lang: Lang) => ({
  weekday: format(date, lang, { weekday: 'short' }),
  number: format(date, lang, { day: 'numeric' }),
});
