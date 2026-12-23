# Grade One

A concept barbershop where your own AI finds the slot, and nothing is booked until you confirm it. Built with [TensorPass AI Connect](https://github.com/tensorpass/aiconnect).

- [Watch the demo](https://grade-one-barber.vercel.app/?demo=ok): asks the question for you, then leaves the decision to you. Its answers are scripted
- [Open the live page](https://grade-one-barber.vercel.app): works with a real AI
- [Arabic version](https://grade-one-barber.vercel.app/?lang=ar)

## Design decisions

- **The panel answers "when?" first.** The time is the largest thing in it, then the day, then service, barber and price. The barber's photo stays in view.
- **A stray Enter can't book anything.** When the panel opens, focus goes to its title, never to "Book it".
- **The reply never contradicts your choice.** Models often announce a proposal before making it. The page hides that text and shows only what the AI says after you decide. I proposed a way for the SDK to support this in [tensorpass/aiconnect#1139](https://github.com/tensorpass/aiconnect/issues/1139).
- **AI is optional.** Tapping a time opens the same panel without using an AI.
- **The panel never changes under your finger.** A proposal that arrives while you are booking by hand waits until you finish.

## States to try

| Link | What happens |
| --- | --- |
| [`?demo=ok`](https://grade-one-barber.vercel.app/?demo=ok) | The slot is free: confirm or decline it |
| [`?demo=taken`](https://grade-one-barber.vercel.app/?demo=taken) | Someone else books the slot while you decide |
| [`?demo=slow`](https://grade-one-barber.vercel.app/?demo=slow) | The hold runs out after 8 seconds |

Add `&lang=ar` for Arabic. Dark mode is in the header.

## Run it

Needs Node.js 24.

```sh
npm install
npm run dev
```

The demos work straight away. For free answers from a real AI, copy `.env.example` to `.env.local` and add a [TensorPass site key](https://plan.tensorpass.app/sites).

`npm test` runs the booking tests.

## What isn't real

- The shop, its barbers and its prices are invented. Bookings are saved only in your browser, and other people's bookings are made up.
- A fluent speaker hasn't reviewed the Arabic yet.

Photos from Unsplash: [Sami](https://unsplash.com/photos/a-man-getting-his-haircut-1Wxm71sR51s), [Dayo](https://unsplash.com/photos/a-man-getting-his-hair-cut-by-a-barber-9ORXOd7g01s), [Luca](https://unsplash.com/photos/man-in-black-nike-fitted-cap-holding-black-smartphone-bmIJtELt3Ck).

Built with help from Claude Code.
