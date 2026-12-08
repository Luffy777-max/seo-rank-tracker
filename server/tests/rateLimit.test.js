import { test, before, after } from "node:test";
import assert from "node:assert/strict";

// Must be set before the app is loaded (startTestServer imports it lazily)
process.env.AUTH_RATE_LIMIT = "3";

const { startTestServer } = await import("./helpers.js");

let ctx;
before(async () => {
    ctx = await startTestServer();
});
after(() => ctx.stop());

test("repeated login attempts are rate limited", async () => {
    const attempt = () =>
        ctx.request("POST", "/api/auth/login", {
            body: { email: "victim@example.com", password: "guess-guess-guess" },
        });

    for (let i = 0; i < 3; i++) {
        assert.equal((await attempt()).status, 401);
    }

    const limited = await attempt();
    assert.equal(limited.status, 429);
    assert.equal(limited.body.success, false);
    assert.match(limited.body.message, /too many attempts/i);
});
