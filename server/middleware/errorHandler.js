export const notFound = (req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found",
    });
};

// Express 5 forwards errors thrown in async handlers here.
// The unused "next" argument is required: four arguments mark this as an error handler.
export const errorHandler = (err, req, res, next) => {
    if (res.headersSent) return;

    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ success: false, message: "Invalid JSON body" });
    }
    if (err.type === "entity.too.large") {
        return res.status(413).json({ success: false, message: "Request body is too large" });
    }
    if (err.name === "ValidationError" || err.name === "CastError") {
        return res.status(400).json({ success: false, message: "Invalid request data" });
    }

    console.error(`${req.method} ${req.originalUrl} failed:`, err);
    res.status(500).json({ success: false, message: "Server error" });
};
