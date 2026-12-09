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
            <div className="flex min-h-screen items-center justify-center bg-background px-4">
                <div className="panel ticks max-w-md p-10 text-center" role="alert">
                    <AlertCircle size={32} className="mx-auto mb-4 text-danger" />
                    <h2 className="font-display text-3xl text-foreground">Something went wrong</h2>
                    <p className="mt-2 text-sm text-muted-foreground">
                        This page hit an unexpected error. Reloading usually fixes it.
                    </p>
                    <div className="mt-6 flex items-center justify-center gap-2">
                        <button type="button" onClick={() => window.location.reload()} className="btn btn-ink">
                            Reload page
                        </button>
                        <a href="/" className="btn btn-ghost">
                            Go home
                        </a>
                    </div>
                </div>
            </div>
        );
    }
}
