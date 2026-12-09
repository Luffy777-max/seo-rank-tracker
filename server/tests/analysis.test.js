import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startTestServer, waitFor } from "./helpers.js";
import Analysis from "../models/Analysis.js";
import User from "../models/User.js";
import { runAnalysis } from "../services/analysisService.js";
import { recoverStaleJobs } from "../services/jobRecovery.js";
import { consumeAnalysis } from "../utils/usage.js";

let ctx;
before(async () => {
    ctx = await startTestServer();
});
after(() => ctx.stop());

const scrapedPage = {
    statusCode: 200,
    loadTime: 812,
    pageSize: 20480,
    wordCount: 640,
    metadata: { title: "Example", description: "An example page" },
    headings: { h1: 1, h2: 3, h1Texts: ["Example"] },
    links: { internal: 4, external: 2, broken: 0, total: 6 },
    images: { total: 3, missingAlt: 1, withAlt: 2 },
};

const usageOf = async (user) =>
    (await ctx.request("GET", "/api/auth/user", { token: user.token })).body.user.usage;

test("analyze requires authentication", async () => {
    const res = await ctx.request("POST", "/api/analysis/analyze", { body: { url: "example.com" } });
    assert.equal(res.status, 401);
});

test("analyze rejects addresses that are not public websites and keeps the allowance", async () => {
    const user = await ctx.createUser();
    const invalid = ["", "   ", "localhost:3000", "http://127.0.0.1/admin", "192.168.1.1", "not a url", "ftp://example.com", { $gt: "" }];

    for (const url of invalid) {
        const res = await ctx.request("POST", "/api/analysis/analyze", { token: user.token, body: { url } });
        assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(url)}`);
    }

    assert.equal((await usageOf(user)).used, 0);
    assert.equal(await Analysis.countDocuments({ userId: user.id }), 0);
});

test("analyze starts an analysis, counts it, and refunds it when the scan fails", async () => {
    const user = await ctx.createUser();
    const res = await ctx.request("POST", "/api/analysis/analyze", {
        token: user.token,
        body: { url: "example.com/pricing" },
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.usage.used, 1);
    assert.equal(res.body.usage.remaining, 4);

    // No browser API key is configured in tests, so the background scan fails
    const analysis = await waitFor(async () => {
        const check = await ctx.request("GET", `/api/analysis/${res.body.analysisId}`, { token: user.token });
        return check.body.analysis.status === "failed" ? check.body.analysis : null;
    });

    assert.equal(analysis.url, "https://example.com/pricing");
    assert.match(analysis.error, /couldn't load this page/i);
    await waitFor(async () => (await usageOf(user)).used === 0);
});

test("free accounts are stopped at the daily limit, which resets the next UTC day", async () => {
    const user = await ctx.createUser();
    await User.updateOne({ _id: user.id }, { analysisCount: 5, lastAnalysisDate: new Date() });

    const blocked = await ctx.request("POST", "/api/analysis/analyze", { token: user.token, body: { url: "example.com" } });
    assert.equal(blocked.status, 429);
    assert.equal(blocked.body.code, "DAILY_LIMIT_REACHED");
    assert.equal((await usageOf(user)).remaining, 0);
    assert.equal(await Analysis.countDocuments({ userId: user.id }), 0);

    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await User.updateOne({ _id: user.id }, { analysisCount: 5, lastAnalysisDate: yesterday });
    assert.equal((await usageOf(user)).remaining, 5);

    const allowed = await ctx.request("POST", "/api/analysis/analyze", { token: user.token, body: { url: "example.com" } });
    assert.equal(allowed.status, 201);
    assert.equal(allowed.body.usage.used, 1);
});

test("simultaneous requests cannot exceed the daily limit", async () => {
    const user = await ctx.createUser();
    await User.updateOne({ _id: user.id }, { analysisCount: 3, lastAnalysisDate: new Date() });

    const reservations = await Promise.all(Array.from({ length: 6 }, () => consumeAnalysis(user.id)));

    assert.equal(reservations.filter(Boolean).length, 2);
    assert.equal((await User.findById(user.id)).analysisCount, 5);
});

test("pro accounts have no daily limit", async () => {
    const user = await ctx.createUser();
    await User.updateOne({ _id: user.id }, { plan: "pro", analysisCount: 50, lastAnalysisDate: new Date() });

    const res = await ctx.request("POST", "/api/analysis/analyze", { token: user.token, body: { url: "example.com" } });
    assert.equal(res.status, 201);
    assert.equal(res.body.usage.limit, null);
});

test("users cannot read or delete each other's analyses", async () => {
    const owner = await ctx.createUser();
    const stranger = await ctx.createUser();
    const analysis = await Analysis.create({ userId: owner.id, url: "https://example.com/", status: "completed" });

    assert.equal((await ctx.request("GET", `/api/analysis/${analysis._id}`, { token: stranger.token })).status, 404);
    assert.equal((await ctx.request("DELETE", `/api/analysis/${analysis._id}`, { token: stranger.token })).status, 404);
    assert.equal((await ctx.request("GET", `/api/analysis/${analysis._id}`, { token: owner.token })).status, 200);
});

test("a malformed id is a 404, not a server error", async () => {
    const user = await ctx.createUser();
    assert.equal((await ctx.request("GET", "/api/analysis/not-an-id", { token: user.token })).status, 404);
    assert.equal((await ctx.request("DELETE", "/api/analysis/123", { token: user.token })).status, 404);
});

test("a running analysis cannot be deleted, a finished one can", async () => {
    const user = await ctx.createUser();
    const analysis = await Analysis.create({ userId: user.id, url: "https://example.com/", status: "processing" });

    const running = await ctx.request("DELETE", `/api/analysis/${analysis._id}`, { token: user.token });
    assert.equal(running.status, 409);

    await Analysis.updateOne({ _id: analysis._id }, { status: "completed" });
    const finished = await ctx.request("DELETE", `/api/analysis/${analysis._id}`, { token: user.token });
    assert.equal(finished.status, 200);
    assert.equal(await Analysis.countDocuments({ _id: analysis._id }), 0);
});

test("the list supports search, status filter, sorting and paging across all results", async () => {
    const user = await ctx.createUser();
    const other = await ctx.createUser();
    await Analysis.create([
        { userId: user.id, url: "https://alpha.com/", status: "completed", overallScore: 40 },
        { userId: user.id, url: "https://beta.com/", status: "completed", overallScore: 90 },
        { userId: user.id, url: "https://gamma.com/a.b", status: "failed" },
        { userId: user.id, url: "https://gammaXb.com/", status: "completed", overallScore: 70 },
        { userId: other.id, url: "https://alpha.com/", status: "completed", overallScore: 10 },
    ]);
    const list = async (query) => (await ctx.request("GET", `/api/analysis/list?${query}`, { token: user.token })).body;

    const all = await list("");
    assert.equal(all.pagination.total, 4, "only the user's own analyses are listed");

    const searched = await list("q=BETA");
    assert.deepEqual(searched.analyses.map((a) => a.url), ["https://beta.com/"]);

    // "." is searched literally rather than as a regex wildcard
    const literal = await list("q=a.b");
    assert.deepEqual(literal.analyses.map((a) => a.url), ["https://gamma.com/a.b"]);

    const failed = await list("status=failed");
    assert.deepEqual(failed.analyses.map((a) => a.status), ["failed"]);

    const byScore = await list("status=completed&sort=score_high");
    assert.deepEqual(byScore.analyses.map((a) => a.overallScore), [90, 70, 40]);

    const paged = await list("limit=3&page=2");
    assert.equal(paged.analyses.length, 1);
    assert.equal(paged.pagination.pages, 2);

    const clamped = await list("limit=100000&page=-4");
    assert.equal(clamped.pagination.limit, 50);
    assert.equal(clamped.pagination.page, 1);

    assert.equal("issues" in all.analyses[0], false, "the list leaves out the heavy report fields");
});

test("stats are calculated over every analysis, not just one page", async () => {
    const user = await ctx.createUser();
    assert.deepEqual((await ctx.request("GET", "/api/analysis/stats", { token: user.token })).body.stats, {
        total: 0,
        completed: 0,
        averageScore: null,
    });

    await Analysis.create([
        ...Array.from({ length: 12 }, () => ({ userId: user.id, url: "https://a.com/", status: "completed", overallScore: 60 })),
        { userId: user.id, url: "https://a.com/", status: "completed", overallScore: 99 },
        { userId: user.id, url: "https://a.com/", status: "failed" },
    ]);

    const res = await ctx.request("GET", "/api/analysis/stats", { token: user.token });
    assert.deepEqual(res.body.stats, { total: 14, completed: 13, averageScore: 63 });
});

test("runAnalysis stores a completed report and keeps scores within 0-100", async () => {
    const user = await ctx.createUser();
    const analysis = await Analysis.create({ userId: user.id, url: "https://example.com/", status: "processing" });

    await runAnalysis(analysis, {
        scrape: async () => ({ success: true, data: scrapedPage }),
        audit: async () => ({
            success: true,
            data: {
                overallScore: 87.6,
                categories: { seo: 140, performance: -5, accessibility: "72", bestPractices: null },
                keywords: [{ word: "example", count: 12, density: 1.9 }, { word: "", count: 1, density: 1 }],
                issues: [
                    { severity: "critical", category: "Meta", message: "Missing description", recommendation: "Add one" },
                    { severity: "catastrophic", category: "Other", message: "Unknown severity", recommendation: "" },
                    { severity: "info", category: "Empty", message: "" },
                ],
            },
        }),
    });

    const saved = await Analysis.findById(analysis._id).lean();
    assert.equal(saved.status, "completed");
    assert.equal(saved.overallScore, 88);
    assert.deepEqual(saved.categories, { seo: 100, performance: 0, accessibility: 72, bestPractices: 0 });
    assert.deepEqual(saved.keywords.map((k) => k.word), ["example"]);
    assert.deepEqual(saved.issues.map((i) => i.severity), ["critical", "info"]);
    assert.equal(saved.wordCount, 640);
    assert.equal(saved.metadata.title, "Example");
    assert.equal(saved.error, "");
});

test("runAnalysis records why an analysis failed and refunds the allowance", async () => {
    const failures = [
        [{ scrape: async () => ({ success: false, error: "net::ERR_NAME_NOT_RESOLVED" }) }, /couldn't load this page/i],
        [{ scrape: async () => ({ success: true, data: { ...scrapedPage, statusCode: 404 } }) }, /HTTP 404/],
        [{ scrape: async () => ({ success: true, data: scrapedPage }), audit: async () => ({ success: false, error: "503" }) }, /AI audit could not be completed/i],
        [{ scrape: async () => { throw new Error("boom"); } }, /something went wrong/i],
    ];

    for (const [services, message] of failures) {
        const user = await ctx.createUser();
        await User.updateOne({ _id: user.id }, { analysisCount: 1, lastAnalysisDate: new Date() });
        const analysis = await Analysis.create({ userId: user.id, url: "https://example.com/", status: "processing" });

        await runAnalysis(analysis, { audit: async () => assert.fail("audit must not run"), ...services });

        const saved = await Analysis.findById(analysis._id);
        assert.equal(saved.status, "failed");
        assert.match(saved.error, message);
        assert.equal(saved.error.includes("ERR_NAME_NOT_RESOLVED"), false, "internal errors are not shown to users");
        assert.equal((await User.findById(user.id)).analysisCount, 0);
    }
});

test("analyses left unfinished by a crash are marked failed, recent ones are left alone", async () => {
    const user = await ctx.createUser();
    const [stuck, recent] = await Analysis.create([
        { userId: user.id, url: "https://stuck.com/", status: "processing" },
        { userId: user.id, url: "https://recent.com/", status: "processing" },
    ]);
    // Two analyses were counted today; only the interrupted one should be given back
    await User.updateOne({ _id: user.id }, { analysisCount: 2, lastAnalysisDate: new Date() });
    // Bypass Mongoose so updatedAt can be set in the past
    await Analysis.collection.updateOne({ _id: stuck._id }, { $set: { updatedAt: new Date(Date.now() - 30 * 60 * 1000) } });

    await recoverStaleJobs();

    const stuckNow = await Analysis.findById(stuck._id);
    assert.equal(stuckNow.status, "failed");
    assert.match(stuckNow.error, /interrupted/i);
    assert.equal((await Analysis.findById(recent._id)).status, "processing");
    // The interrupted analysis is refunded; the still-running one is not
    assert.equal((await User.findById(user.id)).analysisCount, 1);
});
