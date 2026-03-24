import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export default function Auth({ isLogin }) {
  const [username, setUsername] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    
    const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";
    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}${endpoint}`, {
        username,
        password,
        nickname
      });
      
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.error || "Authentication failed");
    }
  };

  return (
    <div style={{
      width: "100vw", height: "100vh", display: "flex", 
      alignItems: "center", justifyContent: "center", 
      background: "#0a0a1a", color: "#fff", fontFamily: "system-ui"
    }}>
      <form 
        onSubmit={handleSubmit} 
        style={{
          background: "rgba(255,255,255,0.05)", padding: "40px", 
          borderRadius: "8px", border: "1px solid #333",
          display: "flex", flexDirection: "column", gap: "16px",
          width: "100%", maxWidth: "360px"
        }}
      >
        <h2 style={{ textAlign: "center", margin: "0 0 16px 0", color: "#4fd1ff" }}>
          {isLogin ? "Welcome Back" : "Create Account"}
        </h2>
        
        {error && <div style={{ color: "#ff3b3b", fontSize: "14px", textAlign: "center" }}>{error}</div>}
        
        <input 
          type="text" 
          placeholder="Username (Login ID)" 
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          style={{ padding: "12px", borderRadius: "4px", border: "none", background: "rgba(0,0,0,0.5)", color: "#fff" }}
        />
        {!isLogin && (
          <input 
            type="text" 
            placeholder="Nickname (Optional Display Name)" 
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            style={{ padding: "12px", borderRadius: "4px", border: "none", background: "rgba(0,0,0,0.5)", color: "#fff" }}
          />
        )}
        <input 
          type="password" 
          placeholder="Password" 
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          style={{ padding: "12px", borderRadius: "4px", border: "none", background: "rgba(0,0,0,0.5)", color: "#fff" }}
        />
        
        <button 
          type="submit"
          style={{ 
            padding: "14px", background: "#4fd1ff", color: "#000", 
            border: "none", borderRadius: "4px", fontWeight: "bold", 
            cursor: "pointer", marginTop: "8px" 
          }}
        >
          {isLogin ? "LOGIN" : "SIGN UP"}
        </button>

        <p style={{ textAlign: "center", fontSize: "14px", color: "#aaa", marginTop: "16px" }}>
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <span 
            style={{ color: "#4fd1ff", cursor: "pointer", textDecoration: "underline" }}
            onClick={() => navigate(isLogin ? "/signup" : "/login")}
          >
            {isLogin ? "Sign Up" : "Login"}
          </span>
        </p>
      </form>
    </div>
  );
}
