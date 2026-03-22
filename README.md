# James Against Humanity 🃏

A Cards Against Humanity-style party game personalised for James. Built with Next.js 14, TypeScript, Tailwind CSS, Supabase Realtime, Framer Motion, and Zustand.

## Features

- **3–8 players** over real-time multiplayer via Supabase WebSockets
- **20 black cards** + **101 white cards** (including the legendary "Whatever James Would Do")
- Lobby with shareable 4-character room codes
- 60-second submission timer with countdown ring
- Card flip animation when the Czar reveals submissions
- Czar rotation, point tracking, 10-point win condition
- "James's Pick" special card with full-screen animation
- Confetti on the results screen
- Dark mode only. Always.
- PWA-ready (add to home screen on mobile)

---

## Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project (free tier works fine)

---

## Setup

### 1. Clone the repo

```bash
git clone <repo-url>
cd james-against-humanity
npm install
```

### 2. Configure Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Open the **SQL Editor** and run the migration:

```bash
# Copy the contents of supabase/migrations/001_initial_schema.sql
# and paste into the Supabase SQL Editor, then click Run
```

3. Go to **Project Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon/public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 3. Environment variables

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Deployment (Vercel)

```bash
npm install -g vercel
vercel
```

Add the two environment variables in the Vercel dashboard under **Settings → Environment Variables**.

---

## Project Structure

```
/app
  /page.tsx                    Landing page (create/join)
  /lobby/[roomCode]/page.tsx   Waiting room
  /game/[roomCode]/page.tsx    Main game screen
  /results/[roomCode]/page.tsx End of game scoreboard

/components
  /cards
    BlackCard.tsx              Black prompt card
    WhiteCard.tsx              White answer card
    CardHand.tsx               Player's hand of cards
  /game
    Timer.tsx                  Circular countdown timer
    PlayerList.tsx             Player avatars + score bars
    SubmissionPile.tsx         Face-down pile + flip reveal
    Toast.tsx                  Toast notification system
    JamesSpecialAnimation.tsx  Full-screen James's Pick animation
  /lobby
    RoomCode.tsx               Copyable 4-char room code display

/lib
  supabase.ts                  Supabase client + DB types + helpers
  gameEngine.ts                Pure game logic (unit-testable)
  cards.ts                     All card data + shuffle utilities

/store
  gameStore.ts                 Zustand global state

/supabase/migrations
  001_initial_schema.sql       Full DB schema + RLS + Realtime
```

---

## How to Play

1. One player creates a room and shares the 4-character code
2. Everyone joins and toggles "Ready"
3. Host starts the game — each player gets 7 white cards
4. A black card is revealed; everyone except the **Card Czar** submits their funniest white card within 60 seconds
5. The Czar flips each submission and picks their favourite
6. The winner gets a point; Czar rotates to the next player
7. First to **10 points** wins (or play until all black cards are exhausted)

---

## Supabase Environment Variables

| Variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Dashboard → Settings → API → anon/public |

---

## Tech Stack

| Tool | Purpose |
|---|---|
| Next.js 14 (App Router) | Framework |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| Supabase | Database + Realtime WebSockets |
| Framer Motion | Animations (card flip, confetti, transitions) |
| Zustand | Client-side game state |
| Howler.js | Sound effects (optional) |
