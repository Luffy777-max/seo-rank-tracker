import { useEffect, useRef, type ReactNode } from "react";

interface ConfirmDialogProps {
    open: boolean;
    title: string;
    description: ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    busy?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

/**
 * Accessible confirmation dialog. Focus moves to the cancel button on open,
 * Escape and a backdrop click close it, and focus returns to whatever opened it.
 */
export default function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel = "Delete",
    cancelLabel = "Cancel",
    busy = false,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    const cancelRef = useRef<HTMLButtonElement>(null);
    const openerRef = useRef<HTMLElement | null>(null);

    useEffect(() => {
        if (!open) return;

        openerRef.current = document.activeElement as HTMLElement | null;
        cancelRef.current?.focus();

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.stopPropagation();
                onCancel();
            }
        };

        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            openerRef.current?.focus?.();
        };
    }, [open, onCancel]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onCancel();
            }}
        >
            <div
                className="panel ticks w-full max-w-md p-6"
                role="dialog"
                aria-modal="true"
                aria-labelledby="confirm-dialog-title"
            >
                <p className="label">Confirm</p>
                <h2 id="confirm-dialog-title" className="mt-2 font-display text-2xl text-foreground">
                    {title}
                </h2>
                <div className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</div>

                <div className="mt-6 flex items-center justify-end gap-2">
                    <button ref={cancelRef} type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>
                        {cancelLabel}
                    </button>
                    <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
                        {busy ? "Working…" : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}
