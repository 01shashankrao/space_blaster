import React from "react";
import { HashRouter as Router, Routes, Route } from "react-router-dom";
import GameEngine from "./game/GameEngine";
import HUD from "./components/HUD";

function MainApp() {
  return (
    <div className="app">
      {/* Main Game Area */}
      <main className="game-area">
        <GameEngine />
        <HUD />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<MainApp />} />
      </Routes>
    </Router>
  );
}
