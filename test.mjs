// Test client for server.mjs — spawns it, runs initialize → tools/list →
// tools/call (draft_caption, schedule_post, list_scheduled_posts) and asserts.
// Exit 0 + "ALL CHECKS PASSED" means the demo connector works end to end.
import { spawn } from "node:child_process";
import assert from "node:assert/strict";

const server = spawn("node", ["server.mjs"], { cwd: import.meta.dirname, stdio: ["pipe", "pipe", "inherit"] });

let buf = "";
const pending = new Map();
let nextId = 1;
const waiters = [];

server.stdout.on("data", (chunk) => {
  buf += chunk;
  let nl;
  while ((nl = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, nl);
    buf = buf.slice(nl + 1);
    if (!line.trim()) continue;
    const msg = JSON.parse(line);
    if (msg.id !== undefined && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
  }
});

function rpc(method, params) {
  const id = nextId++;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    server.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  });
}

const init = await rpc("initialize", { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "0.1.0" } });
assert.equal(init.result.serverInfo.name, "elvoro-social-mcp-demo");
assert.equal(init.result.protocolVersion, "2024-11-05");
console.log("initialize OK:", init.result.serverInfo.name, init.result.protocolVersion);

server.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");

const list = await rpc("tools/list");
assert.deepEqual(list.result.tools.map((t) => t.name), ["list_scheduled_posts", "draft_caption", "schedule_post"]);
console.log("tools/list OK:", list.result.tools.map((t) => t.name).join(", "));

const draft = await rpc("tools/call", { name: "draft_caption", arguments: { topic: "MCP connectors", platform: "instagram", tone: "funny" } });
const draftText = draft.result.content[0].text;
assert.match(draftText, /MCP connectors/);
console.log("draft_caption OK:", JSON.parse(draftText).caption);

const sched = await rpc("tools/call", { name: "schedule_post", arguments: { caption: "Test post", platform: "linkedin", scheduled_for: "2026-12-04T12:30:00+05:30" } });
assert.equal(JSON.parse(sched.result.content[0].text).post.id, "post_003");
console.log("schedule_post OK: post_003 stored");

const posts = await rpc("tools/call", { name: "list_scheduled_posts", arguments: { status: "scheduled" } });
assert.equal(JSON.parse(posts.result.content[0].text).count, 2);
console.log("list_scheduled_posts OK: 2 scheduled");

const bad = await rpc("tools/call", { name: "nope", arguments: {} });
assert.equal(bad.result.isError, true);
console.log("unknown tool correctly returns isError");

server.kill();
console.log("ALL CHECKS PASSED");
