import React, { useState, useEffect } from "react";
import { HashRouter as Router, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import GameEngine from "./game/GameEngine";
import HUD from "./components/HUD";
import Auth from "./components/Auth";

function ProtectedRoute({ children }) {
  const token = localStorage.getItem("token");
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function MainApp() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className="app">
      {/* Overlay controls for the Fullscreen UI */}
      <div style={{ position: "absolute", bottom: 16, left: 16, display: "flex", gap: "10px", zIndex: 50 }}>
        <span style={{ color: "#4fd1ff", fontWeight: "bold", background: "rgba(0,0,0,0.5)", padding: "8px 16px", borderRadius: "4px" }}>
          Pilot: {user.nickname || user.username}
        </span>
        <button 
          onClick={handleLogout}
          style={{ padding: "8px 16px", background: "#ff3b3b", color: "#fff", border: "none", borderRadius: "4px", cursor: "pointer" }}
        >
          Logout
        </button>
      </div>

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
        <Route path="/login" element={<Auth isLogin={true} />} />
        <Route path="/signup" element={<Auth isLogin={false} />} />
        <Route 
          path="/" 
          element={
            <ProtectedRoute>
              <MainApp />
            </ProtectedRoute>
          } 
        />
      </Routes>
    </Router>
  );
}
