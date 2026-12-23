import "@fontsource-variable/gabarito"
import "@fontsource/atkinson-hyperlegible-next/400.css"
import "@fontsource/atkinson-hyperlegible-next/700.css"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { App } from "./ui/App"
import "./styles.css"

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>)
