import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useApp } from "../context/AppContext";
import { toast } from "react-hot-toast";
import { getSafeRedirect } from "../lib/utils";
import usePageTitle from "../lib/usePageTitle";
import BrandMark from "../components/BrandMark";
import Backdrop from "../components/Backdrop";

const MIN_PASSWORD_LENGTH = 8;

const SPECS = [
    { label: "Free plan", value: "5 audits / day" },
    { label: "Rank scan", value: "Pages 1–5" },
    { label: "Refresh", value: "Daily, 06:00 UTC" },
];

export default function Login({ state }: { state: "login" | "register" }) {
    const isLoginState = state === "login";
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const { user, login, register } = useApp();

    usePageTitle(isLoginState ? "Sign in" : "Create account");

    const [searchParams] = useSearchParams();
    const redirectTo = getSafeRedirect(searchParams.get("redirect"));

    // Covers both a successful sign-in and visiting this page while already signed in
    if (user) {
        return <Navigate to={redirectTo} replace />;
    }

    const handleSubmit = async (e: React.SubmitEvent) => {
        e.preventDefault();
        setLoading(true);

        const result = isLoginState ? await login(email, password) : await register(name, email, password);

        if (!result.success) {
            toast.error(result.message || (isLoginState ? "Login failed" : "Registration failed"));
        }
        setLoading(false);
    };

    return (
        <div className="grid min-h-screen lg:grid-cols-2">
            <aside className="relative isolate hidden overflow-hidden border-r border-border p-10 lg:flex lg:flex-col lg:justify-between">
                <Backdrop />

                <div>
                    <Link to="/" className="inline-flex items-center gap-2.5 text-foreground">
                        <BrandMark className="size-5" />
                        <span className="font-display text-2xl leading-none">Rank Pilot</span>
                    </Link>

                    <h1 className="mt-20 max-w-md font-display text-5xl leading-[1] text-foreground">
                        Find what keeps your pages <span className="phrase text-accent">off page one</span>.
                    </h1>

                    <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted-foreground">
                        One page in, one honest report out — plus the position you actually hold on Google.
                    </p>
                </div>

                <dl className="grid grid-cols-3 gap-6 border-t border-border pt-6">
                    {SPECS.map((spec) => (
                        <div key={spec.label}>
                            <dt className="label">{spec.label}</dt>
                            <dd className="mt-1.5 font-mono text-xs text-foreground">{spec.value}</dd>
                        </div>
                    ))}
                </dl>
            </aside>

            <div className="flex items-center justify-center px-4 py-16 sm:px-8">
                <div className="w-full max-w-md">
                    <Link to="/" className="mb-10 inline-flex items-center gap-2.5 text-foreground lg:hidden">
                        <BrandMark className="size-5" />
                        <span className="font-display text-2xl leading-none">Rank Pilot</span>
                    </Link>

                    <div className="index-rule">
                        <strong>{isLoginState ? "A" : "B"}</strong>
                        <span>{isLoginState ? "Sign in" : "Create account"}</span>
                    </div>

                    <h2 className="mt-6 font-display text-4xl text-foreground">
                        {isLoginState ? "Welcome back" : "Create your account"}
                    </h2>
                    <p className="mt-2 text-sm text-muted-foreground">
                        {isLoginState ? "Sign in to your Rank Pilot account." : "Start analyzing and tracking for free."}
                    </p>

                    <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                        {!isLoginState && (
                            <label className="block">
                                <span className="label block">Name</span>
                                <input
                                    type="text"
                                    required
                                    maxLength={80}
                                    autoComplete="name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Your name"
                                    className="field mt-2"
                                />
                            </label>
                        )}

                        <label className="block">
                            <span className="label block">Email</span>
                            <input
                                type="email"
                                required
                                autoComplete="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                className="field mt-2"
                            />
                        </label>

                        <label className="block">
                            <span className="label block">Password</span>
                            <input
                                type="password"
                                required
                                minLength={isLoginState ? undefined : MIN_PASSWORD_LENGTH}
                                autoComplete={isLoginState ? "current-password" : "new-password"}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder={isLoginState ? "Your password" : "Choose a password"}
                                className="field mt-2"
                            />
                            {!isLoginState && (
                                <span className="mt-2 block font-mono text-[11px] text-muted-foreground">
                                    At least {MIN_PASSWORD_LENGTH} characters.
                                </span>
                            )}
                        </label>

                        <button type="submit" disabled={loading} className="btn btn-ink w-full" id="login-submit-btn">
                            {loading ? <Loader2 size={15} className="animate-spin" /> : isLoginState ? "Sign in" : "Create account"}
                        </button>
                    </form>

                    <p className="mt-6 text-sm text-muted-foreground">
                        {isLoginState ? "Don't have an account?" : "Already have an account?"}
                        {/* Keeps ?redirect= so the visitor still lands where they were going */}
                        <Link
                            to={{ pathname: isLoginState ? "/register" : "/login", search: searchParams.toString() }}
                            className="pl-1 text-accent hover:underline"
                        >
                            {isLoginState ? "Sign up" : "Sign in"}
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
