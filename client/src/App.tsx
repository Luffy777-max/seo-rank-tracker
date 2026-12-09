import { lazy, Suspense } from "react";
import {
    Routes,
    Route,
    useLocation,
    Navigate,
} from "react-router-dom";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import ErrorBoundary from "./components/ErrorBoundary";
import Loading from "./components/Loading";
import Ruler from "./components/Ruler";

import Home from "./pages/Home";
import Login from "./pages/Login";

import { Toaster } from "react-hot-toast";
import { useApp } from "./context/AppContext";

// Signed-in pages are loaded on demand so visitors to the landing page download less
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Analyze = lazy(() => import("./pages/Analyze"));
const Report = lazy(() => import("./pages/Report"));
const History = lazy(() => import("./pages/History"));
const RankTracker = lazy(() => import("./pages/RankTracker"));
const RankDetail = lazy(() => import("./pages/RankDetail"));

export default function App() {
    const { loading } = useApp();
    const location = useLocation();

    const hideNavbar = ["/login", "/register"].includes(
        location.pathname
    );

    // Wait until AppContext finishes checking the saved token
    if (loading) {
        return <Loading />;
    }

    return (
        <>
            <a href="#main-content" className="skip-link">
                Skip to content
            </a>

            {!hideNavbar && <Ruler />}

            <Toaster
                toastOptions={{
                    style: {
                        background: "var(--card)",
                        color: "var(--foreground)",
                        border: "1px solid var(--border)",
                        borderRadius: "var(--radius)",
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.75rem",
                    },
                }}
            />

            {!hideNavbar && <Navbar />}

            {/* Keyed by path so an error on one page clears when navigating away */}
            <main id="main-content">
            <ErrorBoundary key={location.pathname}>
                <Suspense fallback={<Loading />}>
                    <Routes>
                        {/* Public route */}
                        <Route path="/" element={<Home />} />

                        {/* Auth routes (they redirect signed-in users themselves) */}
                        <Route
                            path="/login"
                            element={<Login state="login" />}
                        />

                        <Route
                            path="/register"
                            element={<Login state="register" />}
                        />

                        {/* Protected routes */}
                        <Route element={<ProtectedRoute />}>
                            <Route
                                path="/dashboard"
                                element={<Dashboard />}
                            />

                            <Route
                                path="/analyze"
                                element={<Analyze />}
                            />

                            <Route
                                path="/report/:id"
                                element={<Report />}
                            />

                            <Route
                                path="/history"
                                element={<History />}
                            />

                            <Route
                                path="/rank-tracker"
                                element={<RankTracker />}
                            />

                            <Route
                                path="/rank/:id"
                                element={<RankDetail />}
                            />
                        </Route>

                        {/* Optional: catch unknown URLs */}
                        <Route
                            path="*"
                            element={<Navigate to="/" replace />}
                        />
                    </Routes>
                </Suspense>
            </ErrorBoundary>
            </main>
        </>
    );
}
