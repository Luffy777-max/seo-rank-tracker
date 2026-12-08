import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertCircle } from "lucide-react";

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
}

// Catches rendering errors so a bug on one page shows a message instead of a blank screen
export default class ErrorBoundary extends Component<Props, State> {
    state: State = { hasError: false };

    static getDerivedStateFromError(): State {
        return { hasError: true };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error("Unexpected rendering error:", error, info.componentStack);
    }

    render() {
        if (!this.state.hasError) {
            return this.props.children;
        }

        return (
            <div className="min-h-screen bg-background flex items-center justify-center px-4">
                <div className="text-center bg-card border border-border rounded-2xl p-10 max-w-md" role="alert">
                    <AlertCircle size={48} className="mx-auto text-danger mb-4" />
                    <h2 className="text-xl font-bold text-foreground mb-2">Something went wrong</h2>
                    <p className="text-muted-foreground text-sm mb-6">This page hit an unexpected error. Reloading usually fixes it.</p>
                    <div className="flex items-center justify-center gap-3">
                        <button onClick={() => window.location.reload()} className="bg-primary px-5 py-2.5 rounded-xl text-sm font-semibold text-primary-foreground">
                            Reload page
                        </button>
                        <a href="/" className="px-5 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground border border-border">
                            Go home
                        </a>
                    </div>
                </div>
            </div>
        );
    }
}
