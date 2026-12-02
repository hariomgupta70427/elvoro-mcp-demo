// Elvoro demo MCP server — dependency-free, stdio JSON-RPC 2.0.
// Proves the exact shape Elvoro's AI App Developer role asks for:
// a ChatGPT/Claude/Grok-facing connector over an AI social-media backend.
// The backend here is an in-memory mock (2 seeded posts); the real build
// would swap `db` for Elvoro's REST API + OAuth 2.1/PKCE token flow.
// Run:  node server.mjs        (then speak MCP JSON-RPC on stdin)
// Test: node test.mjs          (spawns the server, exercises every tool)
import readline from "node:readline";

const db = {
  posts: [
    { id: "post_001", platform: "instagram", caption: "Morning chai, shipped code. ☕", status: "scheduled", scheduled_for: "2026-12-03T12:30:00+05:30" },
    { id: "post_002", platform: "linkedin", caption: "What I learned building a Telegram-backed cloud drive.", status: "draft", scheduled_for: null },
  ],
};

const TOOLS = [
  {
    name: "list_scheduled_posts",
    description: "List posts on the social-media backend, optionally filtered by status (draft/scheduled/published).",
    inputSchema: {
      type: "object",
      properties: { status: { type: "string", enum: ["draft", "scheduled", "published"] } },
    },
  },
  {
    name: "draft_caption",
    description: "Draft a short caption + hashtags for a topic on a given platform and tone. Deterministic template, no LLM call — the LLM (ChatGPT/Claude/Grok) supplies the topic and tone.",
    inputSchema: {
      type: "object",
      properties: {
        topic: { type: "string" },
        platform: { type: "string", enum: ["instagram", "linkedin", "x"] },
        tone: { type: "string", enum: ["funny", "helpful", "bold"] },
      },
      required: ["topic", "platform"],
    },
  },
  {
    name: "schedule_post",
    description: "Schedule a caption for a platform at an ISO 8601 time. Returns the stored post id.",
    inputSchema: {
      type: "object",
      properties: {
        caption: { type: "string" },
        platform: { type: "string", enum: ["instagram", "linkedin", "x"] },
        scheduled_for: { type: "string" },
      },
      required: ["caption", "platform", "scheduled_for"],
    },
  },
];

const text = (obj) => ({ content: [{ type: "text", text: JSON.stringify(obj, null, 2) }] });
const err = (code, message) => ({ code, message });

function callTool(name, args = {}) {
  switch (name) {
    case "list_scheduled_posts": {
      const rows = args.status ? db.posts.filter((p) => p.status === args.status) : db.posts;
      return text({ count: rows.length, posts: rows });
    }
    case "draft_caption": {
      if (!args.topic || !args.platform) return { isError: true, ...text({ error: "topic and platform are required" }) };
      const hooks = {
        funny: `Nobody asked for this, but ${args.topic} — explained in 30 seconds.`,
        helpful: `A practical note on ${args.topic}, from something I actually built.`,
        bold: `${args.topic}. Most people get this wrong. Here's the honest version.`,
      };
      const caption = hooks[args.tone || "helpful"];
      const tags = args.platform === "linkedin" ? "#BuildInPublic #AI" : "#dev #ai #buildinpublic";
      return text({ caption, hashtags: tags, platform: args.platform });
    }
    case "schedule_post": {
      if (!args.caption || !args.platform || !args.scheduled_for) {
        return { isError: true, ...text({ error: "caption, platform and scheduled_for are required" }) };
      }
      const id = `post_${String(db.posts.length + 1).padStart(3, "0")}`;
      const post = { id, platform: args.platform, caption: args.caption, status: "scheduled", scheduled_for: args.scheduled_for };
      db.posts.push(post);
      return text({ scheduled: true, post });
    }
    default:
      return { isError: true, ...text({ error: `unknown tool: ${name}` }) };
  }
}

function handle(msg) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0") return null;
  const { id, method, params } = msg;
  // Notifications have no id — acknowledge silently.
  if (id === undefined) return null;
  const ok = (result) => ({ jsonrpc: "2.0", id, result });
  const fail = (code, message) => ({ jsonrpc: "2.0", id, error: err(code, message) });
  switch (method) {
    case "initialize":
      return ok({
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "elvoro-social-mcp-demo", version: "0.1.0" },
      });
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: TOOLS });
    case "tools/call": {
      if (!params?.name) return fail(-32602, "tools/call needs params.name");
      return ok(callTool(params.name, params.arguments || {}));
    }
    default:
      return fail(-32601, `method not found: ${method}`);
  }
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });
rl.on("line", (line) => {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: err(-32700, "parse error") }) + "\n");
    return;
  }
  const res = handle(msg);
  if (res) process.stdout.write(JSON.stringify(res) + "\n");
});
