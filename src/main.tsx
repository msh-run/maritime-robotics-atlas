import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource-variable/inter-tight"
import "@fontsource-variable/roboto-mono"
import "./index.css"
import App from "./App.tsx"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
