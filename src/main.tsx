import "@fontsource-variable/gabarito"
import "@fontsource/atkinson-hyperlegible-next/400.css"
import "@fontsource/atkinson-hyperlegible-next/700.css"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { keepOffline } from "./offline"
import { App } from "./ui/App"
import "./styles.css"

keepOffline()
createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>)
