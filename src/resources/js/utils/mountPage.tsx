import { StrictMode } from "react"
import type { ReactNode } from "react"
import { createRoot } from "react-dom/client"
import "../../css/app.css"
import "bootstrap/dist/js/bootstrap.bundle.min.js"

// Cada view é uma página do Vite: o .html entrega o #root e o .tsx monta a tela nele
export const mountPage = (node: ReactNode): void => {
    const root = document.getElementById("root")
    if (!root) return

    createRoot(root).render(<StrictMode>{node}</StrictMode>)
}
