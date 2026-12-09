import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { LogOut, Menu, Moon, Sun, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext";
import BrandMark from "./BrandMark";

const NAV_LINKS = [
    { path: "/dashboard", label: "Dashboard" },
    { path: "/analyze", label: "Analyze" },
    { path: "/rank-tracker", label: "Rank tracker" },
    { path: "/history", label: "History" },
];

export default function Navbar() {
    const { user, logout } = useApp();
    const { theme, setTheme } = useTheme();
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);

    const loggingOut = useRef(false);

    // Leave the signed-in page first and clear the session once the landing page is showing.
    // Clearing it straight away would make ProtectedRoute bounce the visitor to /login instead.
    const handleLogout = () => {
        if (location.pathname === "/") {
            logout();
            return;
        }
        loggingOut.current = true;
        navigate("/");
    };

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8);
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    useEffect(() => {
        if (!loggingOut.current) return;
        loggingOut.current = false;
        logout();
    }, [location.pathname, logout]);

    // Detail pages highlight the section they belong to
    const isActive = (path: string) => {
        if (path === "/rank-tracker") return location.pathname === path || location.pathname.startsWith("/rank/");
        if (path === "/history") return location.pathname === path || location.pathname.startsWith("/report/");
        return location.pathname === path;
    };

    const nextTheme = theme === "dark" ? "light" : "dark";

    return (
        <nav
            className={`fixed top-0 z-50 w-full border-b transition-colors duration-300 ${
                scrolled ? "border-border bg-background/90 backdrop-blur-md" : "border-transparent bg-background/70 backdrop-blur-sm"
            }`}
        >
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
                <Link to={user ? "/dashboard" : "/"} className="group flex items-center gap-2.5 text-foreground">
                    <BrandMark className="size-5 transition-transform duration-300 group-hover:-translate-y-0.5" />
                    <span className="font-display text-2xl leading-none">Rank Pilot</span>
                </Link>

                {user && (
                    <div className="hidden items-center gap-1 md:flex">
                        {NAV_LINKS.map((link) => (
                            <Link
                                key={link.path}
                                to={link.path}
                                aria-current={isActive(link.path) ? "page" : undefined}
                                className={`border-b-2 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                                    isActive(link.path)
                                        ? "border-accent text-foreground"
                                        : "border-transparent text-muted-foreground hover:text-foreground"
                                }`}
                            >
                                {link.label}
                            </Link>
                        ))}
                    </div>
                )}

                <div className="hidden items-center gap-2 md:flex">
                    <button
                        type="button"
                        onClick={() => setTheme(nextTheme)}
                        className="flex size-9 items-center justify-center border border-border text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                        aria-label={`Switch to ${nextTheme} theme`}
                    >
                        {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                    </button>

                    {user ? (
                        <>
                            <div className="flex items-center gap-2 border border-border px-2.5 py-1.5">
                                <span className="flex size-6 items-center justify-center bg-primary font-mono text-[11px] font-semibold text-primary-foreground">
                                    {user.name.charAt(0).toUpperCase()}
                                </span>
                                <span className="max-w-[9rem] truncate text-sm text-foreground">{user.name}</span>
                                <span className="tag tag-signal">{user.plan}</span>
                            </div>
                            <button type="button" onClick={handleLogout} className="btn btn-ghost">
                                <LogOut size={14} />
                                Log out
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/login" className="btn btn-ghost">
                                Log in
                            </Link>
                            <Link to="/register" className="btn btn-ink">
                                Get started
                            </Link>
                        </>
                    )}
                </div>

                <div className="flex items-center gap-2 md:hidden">
                    <button
                        type="button"
                        onClick={() => setTheme(nextTheme)}
                        className="flex size-9 items-center justify-center border border-border text-muted-foreground"
                        aria-label={`Switch to ${nextTheme} theme`}
                    >
                        {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                    </button>
                    <button
                        type="button"
                        className="flex size-9 items-center justify-center border border-border text-muted-foreground"
                        onClick={() => setMobileOpen(!mobileOpen)}
                        aria-label={mobileOpen ? "Close menu" : "Open menu"}
                        aria-expanded={mobileOpen}
                    >
                        {mobileOpen ? <X size={18} /> : <Menu size={18} />}
                    </button>
                </div>
            </div>

            {mobileOpen && (
                <div className="border-t border-border bg-background md:hidden">
                    <div className="space-y-1 px-4 py-4">
                        {user ? (
                            <>
                                <div className="mb-3 flex items-center gap-3 border border-border p-3">
                                    <span className="flex size-9 items-center justify-center bg-primary font-mono text-xs font-semibold text-primary-foreground">
                                        {user.name.charAt(0).toUpperCase()}
                                    </span>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
                                        <p className="truncate font-mono text-[11px] text-muted-foreground">{user.email}</p>
                                    </div>
                                </div>

                                {NAV_LINKS.map((link) => (
                                    <Link
                                        key={link.path}
                                        to={link.path}
                                        onClick={() => setMobileOpen(false)}
                                        className={`block border-l-2 px-3 py-2.5 font-mono text-xs uppercase tracking-[0.14em] ${
                                            isActive(link.path) ? "border-accent text-foreground" : "border-transparent text-muted-foreground"
                                        }`}
                                    >
                                        {link.label}
                                    </Link>
                                ))}

                                <button
                                    type="button"
                                    onClick={() => {
                                        setMobileOpen(false);
                                        handleLogout();
                                    }}
                                    className="mt-2 flex w-full items-center gap-2 border-t border-border px-3 pt-3 font-mono text-xs uppercase tracking-[0.14em] text-danger"
                                >
                                    <LogOut size={14} />
                                    Log out
                                </button>
                            </>
                        ) : (
                            <div className="grid grid-cols-2 gap-2">
                                <Link to="/login" onClick={() => setMobileOpen(false)} className="btn btn-ghost">
                                    Log in
                                </Link>
                                <Link to="/register" onClick={() => setMobileOpen(false)} className="btn btn-ink">
                                    Get started
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </nav>
    );
}
