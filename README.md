# SamTalk 🎙️
### Talk. Connect. Be Heard.

A production-oriented Clubhouse-style live audio rooms application created & produced by **Sam Kazemi**.

## Stack
- Next.js 15 + TypeScript
- Supabase Auth + Postgres
- LiveKit Cloud for realtime audio/WebRTC
- Tailwind CSS
- Vercel-ready

## Features
- Email/password authentication
- Email verification flow
- Public live-room discovery
- Create / join / leave rooms
- Host / speaker / listener roles
- Raise hand workflow
- Host mute/remove controls
- Room chat
- Participant list
- Responsive mobile/desktop UI
- Protected server-side LiveKit token generation
- Row Level Security (RLS) database schema
- Clean SamTalk branding

## Setup
1. Create a Supabase project.
2. Create a LiveKit Cloud project.
3. Copy `.env.example` to `.env.local` and fill in credentials.
4. Run the SQL in `supabase/schema.sql` inside Supabase SQL Editor.
5. `npm install`
6. `npm run dev`

Never expose `LIVEKIT_API_SECRET` or Supabase service-role credentials to the browser.

## Deploy to GitHub + Vercel
Push this folder to a GitHub repository, import it into Vercel, and add the same environment variables in Vercel Project Settings.

## Environment
See `.env.example`.

© 2026 SamTalk — Created & Produced by Sam Kazemi.
