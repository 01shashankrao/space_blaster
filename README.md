Space Blaster — Complete Package

Folders:
- frontend/  -> React + Vite TypeScript game
- server/    -> Express leaderboard server (file-based)

Dev run:
1) Frontend:
   cd frontend
   npm install
   npm run dev
2) Server (optional for leaderboard):
   cd server
   npm install
   node server.js

Build frontend for production then serve:
cd frontend
npm install
npm run build
# copy or leave build in frontend/dist
cd server
node server.js
Open http://localhost:3000 to serve built frontend + API
