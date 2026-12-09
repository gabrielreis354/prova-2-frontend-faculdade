import type { ReactNode } from "react"
import { useAuthGuard } from "../hooks/useAuthGuard"
import { Header } from "./Header"

type PageProps = {
    title: string
    children: ReactNode
}

// Layout das telas logadas: confere o token ANTES de montar a tela (que só então chama a API)
export const Page = ({ title, children }: PageProps) => {
    const isAuthenticated = useAuthGuard()

    if (!isAuthenticated) return null

    return (
        <>
            <Header />
            <main className="container py-4 flex-grow-1">
                <h1 className="h3 mb-4">{title}</h1>
                {children}
            </main>
        </>
    )
}
