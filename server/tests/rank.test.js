import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startTestServer } from "./helpers.js";
import KeywordTracking from "../models/keywordTracking.js";
import { keywordTracking } from "../services/keywordTrackingService.js";
import { collectPageResults, normalizeDomain, isMatchingDomain } from "../services/rankTrackerService.js";
import { recoverStaleJobs } from "../services/jobRecovery.js";
import { runDailyRankTracking } from "../cron/rankTrackingCron.js";

let ctx;
before(async () => {
    ctx = await startTestServer();
});
after(() => ctx.stop());

const noDelay = async () => {};

const createTracking = (user, overrides = {}) =>
    KeywordTracking.create({
        userId: user.id,
        keyword: `keyword ${Math.random().toString(36).slice(2)}`,
        url: "https://example.com/",
        domain: "example.com",
        status: "completed",
        ...overrides,
    });

const rankResult = (position, extra = {}) => ({
    success: true,
    data: {
        position,
        page: position ? Math.ceil(position / 10) : null,
        title: position ? "Example Domain" : "",
        snippet: "",
        competitors: [{ position: 1, url: "https://rival.com/", domain: "rival.com", title: "Rival", snippet: "" }],
        totalResultsScanned: 30,
        ...extra,
    },
});

test("adding a keyword validates input and normalises keyword and domain", async () => {
    const user = await ctx.createUser();
    const add = (body) => ctx.request("POST", "/api/rank/add", { token: user.token, body });

    assert.equal((await ctx.request("POST", "/api/rank/add", { body: { keyword: "a", url: "example.com" } })).status, 401);
    assert.equal((await add({ keyword: "", url: "example.com" })).status, 400);
    assert.equal((await add({ keyword: "seo", url: "localhost" })).status, 400);
    assert.equal((await add({ keyword: "x".repeat(101), url: "example.com" })).status, 400);
    assert.equal((await add({ keyword: { $gt: "" }, url: "example.com" })).status, 400);

    const created = await add({ keyword: "  Best   SEO Tools ", url: "WWW.Example.com/blog" });
    assert.equal(created.status, 201);
    assert.equal(created.body.tracking.keyword, "best seo tools");
    assert.equal(created.body.tracking.domain, "example.com");
    assert.equal(created.body.tracking.status, "checking");

    const duplicate = await add({ keyword: "best seo tools", url: "https://example.com/other-page" });
    assert.equal(duplicate.status, 409);
});

test("users cannot see or change each other's keywords", async () => {
    const owner = await ctx.createUser();
    const stranger = await ctx.createUser();
    const tracking = await createTracking(owner);
    const as = (method, path) => ctx.request(method, path, { token: stranger.token });

    assert.equal((await as("GET", `/api/rank/${tracking._id}`)).status, 404);
    assert.equal((await as("POST", `/api/rank/${tracking._id}/refresh`)).status, 404);
    assert.equal((await as("PUT", `/api/rank/${tracking._id}/toggle`)).status, 404);
    assert.equal((await as("DELETE", `/api/rank/${tracking._id}`)).status, 404);
    assert.equal((await as("GET", "/api/rank/list")).body.keywords.length, 0);
    assert.equal((await as("GET", "/api/rank/not-an-id")).status, 404);

    assert.equal((await KeywordTracking.findById(tracking._id)).status, "completed");
});

test("a refresh is refused while a check is running, unless that check is stale", async () => {
    const user = await ctx.createUser();
    const tracking = await createTracking(user, { status: "checking" });
    const refresh = () => ctx.request("POST", `/api/rank/${tracking._id}/refresh`, { token: user.token });

    const running = await refresh();
    assert.equal(running.status, 409);

    // Bypass Mongoose so updatedAt can be set in the past
    await KeywordTracking.collection.updateOne({ _id: tracking._id }, { $set: { updatedAt: new Date(Date.now() - 30 * 60 * 1000) } });
    const stale = await refresh();
    assert.equal(stale.status, 200);
});

test("toggle pauses and resumes tracking", async () => {
    const user = await ctx.createUser();
    const tracking = await createTracking(user);
    const toggle = () => ctx.request("PUT", `/api/rank/${tracking._id}/toggle`, { token: user.token });

    assert.equal((await toggle()).body.tracking.active, false);
    assert.equal((await toggle()).body.tracking.active, true);
});

test("a successful check records position, best position, change and one history entry per day", async () => {
    const user = await ctx.createUser();
    const tracking = await createTracking(user, { status: "checking" });

    await keywordTracking(tracking, { tracker: async () => rankResult(12) });
    let saved = await KeywordTracking.findById(tracking._id);
    assert.equal(saved.status, "completed");
    assert.equal(saved.currentPosition, 12);
    assert.equal(saved.currentPage, 2);
    assert.equal(saved.bestPosition, 12);
    assert.equal(saved.positionChange, 0);
    assert.equal(saved.rankHistory.length, 1);
    assert.equal(saved.competitors[0].domain, "rival.com");
    assert.ok(saved.lastChecked);

    // Moving up from 12 to 7 is a +5 change; the same-day entry is replaced, not duplicated
    await keywordTracking(saved, { tracker: async () => rankResult(7) });
    saved = await KeywordTracking.findById(tracking._id);
    assert.equal(saved.currentPosition, 7);
    assert.equal(saved.bestPosition, 7);
    assert.equal(saved.positionChange, 5);
    assert.equal(saved.rankHistory.length, 1);
    assert.equal(saved.rankHistory[0].position, 7);

    // Dropping to 20 keeps the best position
    await keywordTracking(saved, { tracker: async () => rankResult(20) });
    saved = await KeywordTracking.findById(tracking._id);
    assert.equal(saved.bestPosition, 7);
    assert.equal(saved.positionChange, -13);
});

test("a site that is not in the results is recorded as unranked", async () => {
    const user = await ctx.createUser();
    const tracking = await createTracking(user, { status: "checking" });

    await keywordTracking(tracking, { tracker: async () => rankResult(null) });

    const saved = await KeywordTracking.findById(tracking._id);
    assert.equal(saved.status, "completed");
    assert.equal(saved.currentPosition, null);
    assert.equal(saved.rankHistory.length, 1);
    assert.equal(saved.rankHistory[0].position, null);
});

test("a check that reads no results at all fails and keeps the previous ranking", async () => {
    const user = await ctx.createUser();
    const tracking = await createTracking(user, { status: "checking" });
    await keywordTracking(tracking, { tracker: async () => rankResult(4) });

    let attempts = 0;
    const blocked = async () => {
        attempts++;
        return rankResult(null, { competitors: [], totalResultsScanned: 0 });
    };
    const before = await KeywordTracking.findById(tracking._id);
    const result = await keywordTracking(before, { tracker: blocked, retryDelay: noDelay });

    const saved = await KeywordTracking.findById(tracking._id);
    assert.equal(attempts, 2, "the check is retried once");
    assert.equal(result.success, false);
    assert.equal(saved.status, "failed");
    assert.match(saved.error, /previous ranking data was kept/i);
    assert.equal(saved.currentPosition, 4);
    assert.equal(saved.competitors.length, 1);
    assert.equal(saved.rankHistory.length, 1);
    assert.equal(saved.rankHistory[0].position, 4);
});

test("a check that errors is marked failed with a reason", async () => {
    const user = await ctx.createUser();
    const tracking = await createTracking(user, { status: "checking" });

    await keywordTracking(tracking, {
        tracker: async () => ({ success: false, error: "BROWSERBASE_API_KEY is missing" }),
        retryDelay: noDelay,
    });

    const saved = await KeywordTracking.findById(tracking._id);
    assert.equal(saved.status, "failed");
    assert.match(saved.error, /could not be completed/i);
    assert.equal(saved.error.includes("BROWSERBASE"), false, "internal errors are not shown to users");
});

test("the daily run checks only active keywords and survives one of them failing", async () => {
    await KeywordTracking.deleteMany({});
    const user = await ctx.createUser();
    await createTracking(user, { keyword: "first" });
    await createTracking(user, { keyword: "second" });
    await createTracking(user, { keyword: "third" });
    await createTracking(user, { keyword: "paused", active: false });

    const checkedKeywords = [];
    const summary = await runDailyRankTracking({
        delay: noDelay,
        check: async (tracking) => {
            checkedKeywords.push(tracking.keyword);
            if (tracking.keyword === "second") throw new Error("browser crashed");
            return { success: true };
        },
    });

    assert.deepEqual(checkedKeywords.sort(), ["first", "second", "third"]);
    assert.deepEqual(summary, { skipped: false, checked: 2, failed: 1 });
});

test("a daily run does not start while the previous one is still going", async () => {
    await KeywordTracking.deleteMany({});
    const user = await ctx.createUser();
    await createTracking(user);

    let release;
    const gate = new Promise((resolve) => (release = resolve));
    const first = runDailyRankTracking({ delay: noDelay, check: () => gate.then(() => ({ success: true })) });
    const second = await runDailyRankTracking({ delay: noDelay, check: async () => assert.fail("must not run") });

    assert.equal(second.skipped, true);
    release();
    assert.equal((await first).checked, 1);
});

test("rank checks left unfinished by a crash are marked failed", async () => {
    const user = await ctx.createUser();
    const stuck = await createTracking(user, { status: "checking" });
    const recent = await createTracking(user, { status: "checking" });
    await KeywordTracking.collection.updateOne({ _id: stuck._id }, { $set: { updatedAt: new Date(Date.now() - 30 * 60 * 1000) } });

    await recoverStaleJobs();

    assert.equal((await KeywordTracking.findById(stuck._id)).status, "failed");
    assert.equal((await KeywordTracking.findById(recent._id)).status, "checking");
});

test("results pages are numbered continuously and the whole page is kept", () => {
    const all = [];
    const page1 = [{ domain: "a.com" }, { domain: "b.com" }];
    const page2 = [{ domain: "c.com" }, { domain: "blog.example.com" }, { domain: "d.com" }, { domain: "example.com" }];

    assert.equal(collectPageResults(all, page1, "example.com", 1), null);
    const found = collectPageResults(all, page2, "example.com", 2);

    assert.deepEqual({ position: found.position, page: found.page, domain: found.domain }, { position: 4, page: 2, domain: "blog.example.com" });
    assert.deepEqual(all.map((r) => r.position), [1, 2, 3, 4, 5, 6]);
    assert.equal(all[4].domain, "d.com", "results below the match are still collected as competitors");
});

test("domains are normalised and matched including subdomains only", () => {
    assert.equal(normalizeDomain(" https://WWW.Example.com:8080/path "), "example.com");
    assert.equal(isMatchingDomain("example.com", "example.com"), true);
    assert.equal(isMatchingDomain("blog.example.com", "example.com"), true);
    assert.equal(isMatchingDomain("notexample.com", "example.com"), false);
    assert.equal(isMatchingDomain("example.com.evil.net", "example.com"), false);
});
