# NoteVault — Digital Notes Sharing Platform

Full-stack academic notes repository built with React 19, TypeScript, Vite, Tailwind CSS v4, Node.js/Express, Firebase (Auth + Firestore), PDF.js, and the Gemini API.

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and add your `GEMINI_API_KEY` (optional — the AI Study Helper falls back to a labelled mock guide if omitted):
   ```bash
   cp .env.example .env
   ```

3. **Run in development mode (port 3000)**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

4. **Build for production**
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

5. **Run checks & unit tests**
   ```bash
   npm run lint
   npx tsx --test src/utils/*.test.ts firestore.rules.test.ts
   ```
