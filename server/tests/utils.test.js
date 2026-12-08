import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePublicUrl, getDomain, escapeRegex } from "../utils/url.js";
import { getUsage, startOfUtcDay } from "../utils/usage.js";
import { clampScore } from "../services/analysisService.js";

test("parsePublicUrl accepts public websites and adds https when missing", () => {
    assert.equal(parsePublicUrl("example.com").href, "https://example.com/");
    assert.equal(parsePublicUrl("  http://Example.com/Path?q=1 ").href, "http://example.com/Path?q=1");
    assert.equal(parsePublicUrl("sub.example.co.uk/a").hostname, "sub.example.co.uk");
    assert.equal(parsePublicUrl("8.8.8.8").hostname, "8.8.8.8");
});

test("parsePublicUrl rejects anything that is not a public http(s) address", () => {
    const rejected = [
        "",
        "   ",
        null,
        undefined,
        42,
        { $gt: "" },
        "localhost",
        "localhost:5000",
        "http://127.0.0.1",
        "10.0.0.8",
        "172.16.4.1",
        "192.168.0.1",
        "169.254.169.254",
        "http://[::1]/",
        "intranet",
        "printer.local",
        "api.internal",
        "ftp://example.com",
        "javascript:alert(1)",
        "https://user:pass@example.com",
        "not a url",
        `example.com/${"a".repeat(3000)}`,
    ];

    for (const input of rejected) {
        assert.equal(parsePublicUrl(input), null, `expected ${JSON.stringify(input)} to be rejected`);
    }
});

test("getDomain strips www and lowercases", () => {
    assert.equal(getDomain(new URL("https://WWW.Example.com/x")), "example.com");
    assert.equal(getDomain(new URL("https://blog.example.com")), "blog.example.com");
});

test("escapeRegex makes user input literal", () => {
    const pattern = new RegExp(escapeRegex("a.b*(c)"));
    assert.equal(pattern.test("a.b*(c)"), true);
    assert.equal(pattern.test("aXbbbc"), false);
});

test("getUsage only counts analyses from the current UTC day", () => {
    const now = new Date("2026-03-10T15:00:00Z");
    const usage = (user) => {
        const { used, limit, remaining } = getUsage(user, now);
        return { used, limit, remaining };
    };

    assert.deepEqual(usage({ plan: "free", analysisCount: 3, lastAnalysisDate: new Date("2026-03-10T00:00:01Z") }), { used: 3, limit: 5, remaining: 2 });
    assert.deepEqual(usage({ plan: "free", analysisCount: 3, lastAnalysisDate: new Date("2026-03-09T23:59:59Z") }), { used: 0, limit: 5, remaining: 5 });
    assert.deepEqual(usage({ plan: "free", analysisCount: 9, lastAnalysisDate: now }), { used: 9, limit: 5, remaining: 0 });
    assert.deepEqual(usage({ plan: "free", analysisCount: 0, lastAnalysisDate: null }), { used: 0, limit: 5, remaining: 5 });
    assert.deepEqual(usage({ plan: "pro", analysisCount: 40, lastAnalysisDate: now }), { used: 40, limit: null, remaining: null });

    assert.equal(getUsage({ plan: "free" }, now).resetsAt.toISOString(), "2026-03-11T00:00:00.000Z");
    assert.equal(startOfUtcDay(now).toISOString(), "2026-03-10T00:00:00.000Z");
});

test("clampScore turns any model output into a whole number from 0 to 100", () => {
    assert.equal(clampScore(87.6), 88);
    assert.equal(clampScore(140), 100);
    assert.equal(clampScore(-3), 0);
    assert.equal(clampScore("72"), 72);
    assert.equal(clampScore(undefined), 0);
    assert.equal(clampScore("high"), 0);
});
