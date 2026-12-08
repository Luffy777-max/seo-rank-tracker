import { once } from "node:events";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

// Tests run against an in-memory MongoDB and must never reach real services
process.env.JWT_SECRET = "test-secret-not-used-anywhere-else";
process.env.AUTH_RATE_LIMIT ||= "1000";
process.env.ANALYZE_RATE_LIMIT ||= "1000";
process.env.RANK_CHECK_RATE_LIMIT ||= "1000";
delete process.env.BROWSERBASE_API_KEY;
delete process.env.GEMINI_API_KEY;
delete process.env.CORS_ORIGIN;

export async function startTestServer() {
    const mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());

    // Imported here so the environment above is in place before the app reads it
    const { default: app } = await import("../app.js");

    // Unique indexes must exist before the duplicate checks are tested
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));

    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    const request = async (method, path, { body, token, rawBody } = {}) => {
        const response = await fetch(`${baseUrl}${path}`, {
            method,
            headers: {
                ...(body !== undefined || rawBody !== undefined
                    ? { "Content-Type": "application/json" }
                    : {}),
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: rawBody ?? (body !== undefined ? JSON.stringify(body) : undefined),
        });
        const text = await response.text();
        let json = null;
        try {
            json = JSON.parse(text);
        } catch {
            // Non-JSON responses are returned as text
        }
        return { status: response.status, body: json, text, headers: response.headers };
    };

    let userCounter = 0;
    const createUser = async (overrides = {}) => {
        userCounter++;
        const credentials = {
            name: "Test User",
            email: `user${userCounter}-${Date.now()}@example.com`,
            password: "correct-horse-battery",
            ...overrides,
        };
        const res = await request("POST", "/api/auth/register", { body: credentials });
        if (res.status !== 201) {
            throw new Error(`Could not create test user: ${res.status} ${res.text}`);
        }
        return { ...credentials, token: res.body.token, id: res.body.user._id };
    };

    const stop = async () => {
        server.close();
        await mongoose.disconnect();
        await mongo.stop();
    };

    return { request, createUser, stop };
}

// Polls until check() returns a truthy value
export async function waitFor(check, { timeout = 15000, interval = 50 } = {}) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
        const value = await check();
        if (value) return value;
        await new Promise((resolve) => setTimeout(resolve, interval));
    }
    throw new Error("waitFor timed out");
}
