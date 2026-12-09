/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useEffect, useState } from "react";

type Theme = "dark" | "light" | "system";

type ThemeProviderProps = {
    children: React.ReactNode;
    defaultTheme?: Theme;
    storageKey?: string;
};

type ThemeProviderState = {
    theme: Theme;
    setTheme: (theme: Theme) => void;
};

const STORED_THEMES: Theme[] = ["dark", "light", "system"];
const initialState: ThemeProviderState = { theme: "system", setTheme: () => null };

const ThemeProviderContext = createContext<ThemeProviderState>(initialState);

const readStoredTheme = (storageKey: string, fallback: Theme): Theme => {
    try {
        const saved = localStorage.getItem(storageKey);
        return saved && STORED_THEMES.includes(saved as Theme) ? (saved as Theme) : fallback;
    } catch {
        return fallback;
    }
};

export function ThemeProvider({ children, defaultTheme = "system", storageKey = "rankpilot-theme", ...props }: ThemeProviderProps) {
    const [theme, setTheme] = useState<Theme>(() => readStoredTheme(storageKey, defaultTheme));

    // Apply the theme without rewriting the saved preference, so "system" keeps following the OS.
    useEffect(() => {
        const root = window.document.documentElement;
        const media = window.matchMedia("(prefers-color-scheme: dark)");

        const apply = () => {
            const resolved = theme === "system" ? (media.matches ? "dark" : "light") : theme;
            root.classList.remove("light", "dark");
            root.classList.add(resolved);
            root.style.colorScheme = resolved;
        };

        apply();
        if (theme !== "system") return;

        media.addEventListener("change", apply);
        return () => media.removeEventListener("change", apply);
    }, [theme]);

    const value = {
        theme,
        setTheme: (theme: Theme) => {
            localStorage.setItem(storageKey, theme);
            setTheme(theme);
        },
    };

    return (
        <ThemeProviderContext.Provider {...props} value={value}>
            {children}
        </ThemeProviderContext.Provider>
    );
}

export const useTheme = () => {
    const context = useContext(ThemeProviderContext);
    if (context === undefined) throw new Error("useTheme must be used within a ThemeProvider");
    return context;
};
