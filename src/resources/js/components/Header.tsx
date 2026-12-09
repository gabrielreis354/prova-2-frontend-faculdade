import { logout } from "../utils/authCookie"

type NavLink = { href: string; label: string }

export const NAV_LINKS: NavLink[] = [
    { href: "/users", label: "Usuários" },
    { href: "/profile", label: "Meu perfil" },
    { href: "/picture", label: "Minha foto" },
    { href: "/addresses", label: "Endereços" },
    { href: "/courses", label: "Cursos" },
    { href: "/enrollment", label: "Matrícula" },
    { href: "/search", label: "Busca" },
    { href: "/chat", label: "Chat" },
]

const linkClass = (href: string): string => {
    const isActive = window.location.pathname.startsWith(href)
    return `nav-link px-2 text-white ${isActive ? "fw-bold text-decoration-underline" : "opacity-75"}`
}

// Menu comum a todas as telas logadas, com o botão Sair (apaga o cookie e volta ao login)
export const Header = () => {
    const handleLogout = () => logout()

    return (
        <header className="bg-primary text-white shadow-sm">
            <div className="container d-flex flex-wrap align-items-center justify-content-between gap-2 py-2">
                <a className="h5 m-0 text-white text-decoration-none" href="/users">
                    <i className="fa-solid fa-graduation-cap me-2" />Faculdade
                </a>

                <nav className="nav flex-wrap">
                    {NAV_LINKS.map(({ href, label }) => (
                        <a key={href} className={linkClass(href)} href={href}>{label}</a>
                    ))}
                </nav>

                <button type="button" className="btn btn-light btn-sm" onClick={handleLogout}>
                    <i className="fa-solid fa-right-from-bracket me-1" />Sair
                </button>
            </div>
        </header>
    )
}
