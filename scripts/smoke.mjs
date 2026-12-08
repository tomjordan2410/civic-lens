import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:8080";
for (const path of ["/", "/issues/123"]) {
    const response = await fetch(`${base}${path}`);
    assert.equal(response.status, 200, `${path} should serve React`);
    assert.match(response.headers.get("content-type") || "", /text\/html/);
}
const health = await fetch(`${base}/api/health`);
assert.equal(health.status, 200);
assert.deepEqual(await health.json(), { status: "ok" });
const issues = await fetch(`${base}/api/issues`);
assert.equal(issues.status, 401, "Protected API must require authentication");
assert.match(issues.headers.get("content-type") || "", /application\/json/);
console.log("Frontend, SPA fallback, API proxy, and authentication checks passed.");
