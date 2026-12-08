import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startTestServer } from "./helpers.js";
import User from "../models/User.js";

let ctx;
before(async () => {
    ctx = await startTestServer();
});
after(() => ctx.stop());

test("register creates an account and never returns the password hash", async () => {
    const res = await ctx.request("POST", "/api/auth/register", {
        body: { name: "  Ada Lovelace ", email: "  Ada@Example.com ", password: "analytical-engine" },
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(typeof res.body.token, "string");
    assert.equal(res.body.user.name, "Ada Lovelace");
    assert.equal(res.body.user.email, "ada@example.com");
    assert.equal(res.body.user.plan, "free");
    assert.equal("password" in res.body.user, false);
    assert.equal(res.text.includes("$2"), false, "response must not contain a bcrypt hash");

    const stored = await User.findOne({ email: "ada@example.com" }).select("+password");
    assert.notEqual(stored.password, "analytical-engine");
    assert.match(stored.password, /^\$2[aby]\$/);
});

test("register validates its input", async () => {
    const cases = [
        [{ email: "a@example.com", password: "long-enough-pw" }, /required/i],
        [{ name: "A", email: "not-an-email", password: "long-enough-pw" }, /valid email/i],
        [{ name: "A", email: "a@example.com", password: "short" }, /at least 8/i],
        [{ name: "A", email: "a@example.com", password: "x".repeat(100) }, /too long/i],
        [{ name: "A", email: { $gt: "" }, password: "long-enough-pw" }, /required/i],
        [{ name: "A", email: "a@example.com", password: { $gt: "" } }, /required/i],
    ];

    for (const [body, message] of cases) {
        const res = await ctx.request("POST", "/api/auth/register", { body });
        assert.equal(res.status, 400, JSON.stringify(body));
        assert.match(res.body.message, message);
    }
});

test("register rejects an email that is already in use, in any letter case", async () => {
    const user = await ctx.createUser();
    const res = await ctx.request("POST", "/api/auth/register", {
        body: { name: "Copy", email: user.email.toUpperCase(), password: "another-password" },
    });

    assert.equal(res.status, 409);
    assert.equal(res.body.message, "User already exists");
});

test("login returns a token for correct credentials", async () => {
    const user = await ctx.createUser();
    const res = await ctx.request("POST", "/api/auth/login", {
        body: { email: user.email.toUpperCase(), password: user.password },
    });

    assert.equal(res.status, 200);
    assert.equal(typeof res.body.token, "string");
    assert.equal(res.body.user.email, user.email);
    assert.equal("password" in res.body.user, false);
});

test("login gives the same answer for a wrong password and an unknown email", async () => {
    const user = await ctx.createUser();

    const wrongPassword = await ctx.request("POST", "/api/auth/login", {
        body: { email: user.email, password: "not-the-password" },
    });
    const unknownEmail = await ctx.request("POST", "/api/auth/login", {
        body: { email: "nobody@example.com", password: user.password },
    });

    assert.equal(wrongPassword.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.equal(wrongPassword.body.message, unknownEmail.body.message);
});

test("login rejects query-operator objects instead of passing them to MongoDB", async () => {
    const user = await ctx.createUser();
    const res = await ctx.request("POST", "/api/auth/login", {
        body: { email: { $ne: null }, password: user.password },
    });

    assert.equal(res.status, 400);
});

test("the current user endpoint requires a valid token", async () => {
    const user = await ctx.createUser();

    assert.equal((await ctx.request("GET", "/api/auth/user")).status, 401);
    assert.equal((await ctx.request("GET", "/api/auth/user", { token: "garbage" })).status, 401);

    const res = await ctx.request("GET", "/api/auth/user", { token: user.token });
    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, user.email);
    assert.equal("password" in res.body.user, false);
    assert.deepEqual(
        { used: res.body.user.usage.used, limit: res.body.user.usage.limit, remaining: res.body.user.usage.remaining },
        { used: 0, limit: 5, remaining: 5 }
    );
});

test("malformed JSON and unknown routes get JSON errors, not stack traces", async () => {
    const badJson = await ctx.request("POST", "/api/auth/login", { rawBody: "{not json" });
    assert.equal(badJson.status, 400);
    assert.equal(badJson.body.success, false);

    const unknown = await ctx.request("GET", "/api/nope");
    assert.equal(unknown.status, 404);
    assert.equal(unknown.body.success, false);
});

test("health endpoint reports the database connection", async () => {
    const res = await ctx.request("GET", "/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.database, "connected");
});
