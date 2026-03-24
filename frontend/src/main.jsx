import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

// Find the root div in index.html
const rootElement = document.getElementById("root");

// Safety check (prevents crashes)
if (rootElement) {
  createRoot(rootElement).render(<App />);
} else {
  console.error("Root element not found!");
}
