# Habit Duel

A tiny installable web app (PWA) where two people tick daily habits, earn points, and compete live.
React + Vite on the front, Supabase for the shared live data. No logins: you share a private household code.

## 1. Set up Supabase (about 5 minutes)

1. Create a free project at https://supabase.com.
2. Open **SQL Editor**, paste the contents of `supabase/schema.sql`, and run it. This creates the `goals` and `checkins` tables and turns on live updates.
3. Open **Project Settings, API**. Copy the **Project URL** and the **anon public key**.

## 2. Run it locally

```bash
npm install
cp .env.example .env     # then paste your URL and anon key into .env
npm run dev
```

Open the printed URL on your phone (same Wi-Fi) or in your browser.

## 3. Deploy free (so both phones can use it)

Push this folder to GitHub, then import it on Vercel or Netlify. Add the two environment variables
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the host's settings. Build command: `npm run build`, output folder: `dist`.

## 4. Install on the phones

- **Android (Chrome):** menu, then Install app / Add to Home screen.
- **iPhone (Safari):** Share, then Add to Home Screen.

## Using it

1. First person opens the app, enters a name, taps **Create a new code**, joins, and sends the code to the other.
2. Second person enters their name and pastes the same code.
3. Each of you gets starter goals (calorie and protein per meal 1 each, gym 4, cardio outside the gym twice at 2 each, hobby 4, skill 6). Tap **Goals** to rename, change points, add or remove.
4. Main screen: the top card is the week (or month) head-to-head, the card below is the daily checklist. Use the switcher to look at the other person's day (view only). Tap any day in the week strip to jump to it.

## Notes

- Household codes are 4 characters (about 900,000 combinations), so they are easy to share but guessable by a determined stranger. Anyone with the code can read and write the data, so keep it private. Tightening this later means adding login.
- Push notifications are not included yet. They need a Supabase edge function plus web push keys, and are the planned next step.
- Past days can be edited (tap a day in the strip). Future days can't be selected.
