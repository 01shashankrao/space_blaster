import React, { useEffect, useState } from "react";
import { io } from "socket.io-client";
import "./hud.css";

const socket = io(import.meta.env.VITE_API_URL || "http://localhost:5000");

export default function HUD() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const fetchLeaderboard = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/leaderboard`);
      const data = await res.json();
      setList(data);
      setLoading(false);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchLeaderboard();

    socket.on("leaderboardUpdate", (data) => {
      setList(data);
    });

    return () => socket.off("leaderboardUpdate");
  }, []);

  return (
    <>
      <div style={{ position: "absolute", bottom: 16, right: 16, zIndex: 50 }}>
        <button 
          onClick={() => setShowLeaderboard(!showLeaderboard)}
          style={{ 
            padding: "8px 16px", background: "rgba(0, 0, 0, 0.6)", 
            color: "#4fd1ff", border: "1px solid #4fd1ff", borderRadius: "4px", 
            cursor: "pointer", fontWeight: "bold" 
          }}
        >
          {showLeaderboard ? "Close Leaderboard" : "View Leaderboard"}
        </button>
      </div>

      {showLeaderboard && (
        <div style={{
          position: "fixed", top: 0, left: 0, width: "100%", height: "100%", 
          background: "rgba(0, 0, 0, 0.8)", display: "flex", 
          alignItems: "center", justifyContent: "center", zIndex: 100
        }}>
          <div style={{
            background: "#0d0f1a", padding: "32px", borderRadius: "8px", 
            border: "1px solid #2a2d45", width: "400px", maxWidth: "90%",
            boxShadow: "0 10px 30px rgba(0,0,0,0.8)", color: "#cde"
          }}>
            <h2 style={{ textAlign: "center", margin: "0 0 24px 0", color: "#4fd1ff", fontWeight: "300", letterSpacing: "1px" }}>
              GLOBAL RANKINGS
            </h2>
            
            {loading ? (
              <div style={{ textAlign: "center", color: "#888" }}>Syncing data...</div>
            ) : (
              <ol style={{ padding: 0, margin: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: "12px" }}>
                {list.map((entry, i) => (
                  <li 
                    key={entry._id} 
                    style={{ 
                      display: "flex", justifyContent: "space-between", 
                      alignItems: "center", background: "rgba(255,255,255,0.05)",
                      padding: "12px 16px", borderRadius: "4px",
                      borderLeft: `4px solid ${i === 0 ? "#ffd700" : i === 1 ? "#c0c0c0" : i === 2 ? "#cd7f32" : "#3b82f6"}`
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span style={{ fontSize: "16px" }}>{getBadge(i)}</span>
                      <span style={{ fontWeight: i < 3 ? "bold" : "normal", color: i < 3 ? "#fff" : "#aaa" }}>
                        {entry.nickname || entry.username}
                      </span>
                    </div>
                    <strong style={{ color: "#4fd1ff", fontFamily: "monospace", fontSize: "16px" }}>{entry.bestScore}</strong>
                  </li>
                ))}
                {list.length === 0 && <div style={{ textAlign: "center", color: "#666" }}>No scores yet!</div>}
              </ol>
            )}
            
            <button 
              onClick={() => setShowLeaderboard(false)}
              style={{
                width: "100%", padding: "12px", marginTop: "24px", background: "transparent",
                border: "1px solid #444", color: "#888", borderRadius: "4px", cursor: "pointer"
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function getBadge(rank) {
  if (rank === 0) return "🥇";
  if (rank === 1) return "🥈";
  if (rank === 2) return "🥉";
  return "⭐";
}
