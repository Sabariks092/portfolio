import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./index.css";

// StrictMode is left off on purpose: it would start the WebGL keyboard and scroll engine twice in development.
createRoot(document.getElementById("root")).render(<App />);
