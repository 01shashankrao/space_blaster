Space Blaster — Advanced (React + TypeScript + Canvas)
=========================================================

Features included:
- TypeScript React frontend with Vite
- Canvas-based game with particles, improved enemy AI, and boss encounter
- WebAudio-generated sound effects (no external files required)
- Simple Express backend for persistent leaderboard (file-based JSON)
- Secure-by-design notes: no eval(), no remote code execution, input sanitized on server

Quick start (dev)
1. Frontend:
   cd frontend
   npm install
   npm run dev
2. Server (leaderboard):
   cd server
   npm install
   node server.js
3. Open http://localhost:5173

Build
- Frontend: npm run build (in /frontend)
- Server: run with node server.js (production deployments should use process manager)

Notes
- The leaderboard endpoint accepts POST /api/leaderboard with { name, score } and stores in server/leaderboard.json
- If you want sounds from files, drop them into public/assets and update the GameEngine to load via fetch/Audio.
