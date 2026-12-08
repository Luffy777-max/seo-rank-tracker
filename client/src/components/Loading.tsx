export default function Loading() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-background" role="status" aria-label="Loading">
            <div className="size-9 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
    );
}
