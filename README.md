# LinguaFlow AI

Single-page, dark-themed Next.js app for interactive English speaking practice.

## Features

- Scenario-based roleplay (professional, daily life, travel)
- Gemini API powered AI conversation + feedback
- Web Speech API speech-to-text and text-to-speech
- Session-end performance summary (strengths, improvements, score)
- TR/EN interface toggle
- Conversation history panel + session export (JSON)
- Production metadata (`manifest`, `robots`, `sitemap`) and custom `error/loading/not-found`

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env.local` from `.env.example`:

```bash
copy .env.example .env.local
```

3. Add your Gemini API key to `.env.local`:

```env
GEMINI_API_KEY=your_real_key
```

4. Run development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Notes

- For voice recognition, use a Chromium-based browser (Chrome/Edge).
- The microphone button works as press-and-hold.
- Use HTTPS in production so microphone permissions work reliably.

## Production Deployment (Vercel)

1. Push the project to GitHub.
2. Import the repository in Vercel.
3. Add environment variable in Vercel Project Settings:
   - `GEMINI_API_KEY`
4. Deploy.
5. Verify Analytics and Speed Insights events in Vercel dashboard.

## Pre-Launch Checklist

- `npm run build` passes locally
- `GEMINI_API_KEY` is set in hosting platform
- Microphone permissions tested in Chrome/Edge
- End-to-end flow tested:
  - start simulation
  - hold-to-talk
  - feedback updates
  - summary generation
  - session export
