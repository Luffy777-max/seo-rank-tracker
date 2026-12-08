/* eslint-disable react-refresh/only-export-components */
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";
import axios, { type AxiosInstance } from "axios";
import { toast } from "react-hot-toast";
import type { User } from "../types";
import { getErrorMessage } from "../lib/utils";

interface AuthResult {
    success: boolean;
    message?: string;
}

interface AppContextType {
    user: User | null;
    token: string | null;
    loading: boolean;
    api: AxiosInstance;
    login: (email: string, password: string) => Promise<AuthResult>;
    register: (name: string, email: string, password: string) => Promise<AuthResult>;
    logout: () => void;
    // Re-reads the account, e.g. to update the analyses left today
    refreshUser: () => Promise<void>;
}

const BACKEND_URL =
    import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(
        localStorage.getItem("token")
    );
    // Only wait on startup when there is a saved session to verify
    const [loading, setLoading] = useState(
        () => localStorage.getItem("token") !== null
    );

    const logout = useCallback(() => {
        localStorage.removeItem("token");
        setToken(null);
        setUser(null);
    }, []);

    // Create Axios instance only once
    const api = useMemo(() => {
        const instance = axios.create({
            baseURL: BACKEND_URL,
        });

        instance.interceptors.request.use((config) => {
            const token = localStorage.getItem("token");

            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }

            return config;
        });

        // A rejected token means the session expired: sign out instead of failing silently
        instance.interceptors.response.use(
            (response) => response,
            (error) => {
                const sentToken = Boolean(error.config?.headers?.Authorization);

                if (error.response?.status === 401 && sentToken) {
                    if (localStorage.getItem("token")) {
                        toast.error("Your session has expired. Please sign in again.", {
                            id: "session-expired",
                        });
                    }
                    logout();
                }

                return Promise.reject(error);
            }
        );

        return instance;
    }, [logout]);

    const refreshUser = useCallback(async () => {
        try {
            const { data } = await api.get("/api/auth/user");

            if (data.success) {
                setUser(data.user);
            }
        } catch {
            // Keep showing the last known account details
        }
    }, [api]);

    // Verify the saved session when the app starts
    useEffect(() => {
        if (!token) return;

        let cancelled = false;

        api.get("/api/auth/user")
            .then(({ data }) => {
                if (cancelled) return;
                if (data.success) {
                    setUser(data.user);
                } else {
                    logout();
                }
            })
            .catch((error) => {
                if (cancelled) return;
                // 401 is handled by the interceptor. Stay signed in through network
                // hiccups, but drop a session whose account no longer exists.
                if (error.response?.status === 404) {
                    logout();
                } else if (!error.response) {
                    toast.error("Can't reach the server. Some data may not load.", {
                        id: "server-unreachable",
                    });
                }
            })
            .finally(() => {
                // Always stop waiting, even if this check was superseded by a sign-out
                setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [token, api, logout]);

    const startSession = useCallback((newToken: string, newUser: User) => {
        localStorage.setItem("token", newToken);
        setToken(newToken);
        setUser(newUser);
    }, []);

    const login = useCallback(
        async (email: string, password: string): Promise<AuthResult> => {
            try {
                const res = await api.post("/api/auth/login", {
                    email,
                    password,
                });

                if (res.data.success) {
                    startSession(res.data.token, res.data.user);
                    return { success: true };
                }

                return {
                    success: false,
                    message: res.data.message,
                };
            } catch (error) {
                return {
                    success: false,
                    message: getErrorMessage(error, "Login failed"),
                };
            }
        },
        [api, startSession]
    );

    const register = useCallback(
        async (name: string, email: string, password: string): Promise<AuthResult> => {
            try {
                const res = await api.post("/api/auth/register", {
                    name,
                    email,
                    password,
                });

                if (res.data.success) {
                    startSession(res.data.token, res.data.user);
                    return { success: true };
                }

                return {
                    success: false,
                    message: res.data.message,
                };
            } catch (error) {
                return {
                    success: false,
                    message: getErrorMessage(error, "Registration failed"),
                };
            }
        },
        [api, startSession]
    );

    const value = useMemo<AppContextType>(
        () => ({
            user,
            token,
            loading,
            api,
            login,
            register,
            logout,
            refreshUser,
        }),
        [user, token, loading, api, login, register, logout, refreshUser]
    );

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );
}

export function useApp() {
    const context = useContext(AppContext);

    if (!context) {
        throw new Error(
            "useApp must be used within an AppProvider"
        );
    }

    return context;
}
