export default function Loading() {
    return (
        <div className="flex min-h-screen items-center justify-center bg-background" role="status" aria-label="Loading">
            <div className="flex flex-col items-center gap-4">
                <div className="spinner" />
                <p className="label">Loading</p>
            </div>
        </div>
    );
}
