import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useApp } from "../context/AppContext";
import Loading from "./Loading";

export default function ProtectedRoute() {
    const { token, loading } = useApp();
    const location = useLocation();

    if (loading) {
        return <Loading />;
    }

    if (!token) {
        // Remember where the visitor was going so they land there after signing in
        const redirect = encodeURIComponent(location.pathname + location.search);
        return <Navigate to={`/login?redirect=${redirect}`} replace />;
    }

    return <Outlet />;
}
