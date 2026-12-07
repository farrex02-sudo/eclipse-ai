# ECLIPSE AI

A Claude-inspired AI chat starter built with Next.js and the Groq API.

## What is included
- Responsive dark/light interface
- Streaming AI responses
- Multiple conversations saved in browser local storage
- Markdown and code formatting
- Copy responses, delete chats, regenerate by sending a follow-up
- API key kept on the server (not exposed in browser code)

## Run locally
1. Install Node.js 18.17 or newer.
2. Extract this project and open a terminal in the project folder.
3. Run `npm install`.
4. Copy `.env.example` to `.env.local`.
5. Create a Groq API key in your own account and put it in `.env.local`:
   `GROQ_API_KEY=your_key_here`
6. Run `npm run dev` and open `http://localhost:3000`.

Never commit `.env.local` or share your API key. API usage may have limits and can change; check your provider account for current limits and terms.

## Deploy free on Vercel
1. Create a GitHub repository and upload these project files (do not upload `.env.local`).
2. Import that repository into Vercel.
3. In Vercel Project Settings → Environment Variables, add `GROQ_API_KEY` and optionally `GROQ_MODEL`.
4. Deploy. Vercel will assign a free `*.vercel.app` address if available.
5. A free custom `.com` domain is not included; use the Vercel subdomain or a domain you own.

## Notes
This is a working starter, not a hosted service already deployed. You need your own provider API key and hosting account. Free-tier availability, rate limits, model names and hosting quotas can change.
