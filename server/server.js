import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";
import connectDB from "./config/db.js";
import { startRankTrackingCron } from "./cron/rankTrackingCron.js";
import { recoverStaleJobs } from "./services/jobRecovery.js";

const missing = ["MONGODB_URI", "JWT_SECRET"].filter((name) => !process.env[name]);
if (missing.length) {
    console.error(
        `Missing required environment variables: ${missing.join(", ")}. ` +
            "Copy server/.env.example to server/.env and fill them in."
    );
    process.exit(1);
}

for (const name of ["BROWSERBASE_API_KEY", "GEMINI_API_KEY"]) {
    if (!process.env[name]) {
        console.warn(`${name} is not set: analyses and rank checks will fail until it is.`);
    }
}

try {
    await connectDB();
} catch (error) {
    console.error("Could not connect to MongoDB:", error.message);
    process.exit(1);
}

// Mark jobs that a previous crash or restart left unfinished, now and periodically
const recover = () =>
    recoverStaleJobs().catch((error) => {
        console.error("Stale job recovery failed:", error.message);
    });
recover();
setInterval(recover, 5 * 60 * 1000).unref();

// Set ENABLE_CRON=false on all but one instance when running several servers
if (process.env.ENABLE_CRON !== "false") {
    startRankTrackingCron();
}

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST;

const onListening = () => {
    console.log(`Server running on port ${PORT}`);
};
const server = HOST ? app.listen(PORT, HOST, onListening) : app.listen(PORT, onListening);

const shutdown = (signal) => {
    console.log(`${signal} received, shutting down...`);
    server.close(async () => {
        await mongoose.disconnect().catch(() => {});
        process.exit(0);
    });
    // Don't hang forever on open connections
    setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
