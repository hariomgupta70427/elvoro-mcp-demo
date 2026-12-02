# Elvoro — MCP connector demo (proof for the AI App Developer application)

Built 2 Dec 2026 for the Elvoro Ltd AI App Developer role (freelance, remote,
Himalayas, posted 19 Nov 2026, apply before 21 Jan 2027):
https://himalayas.app/companies/elvoro/jobs/ai-app-developer-chatgpt-claude-grok-connectors-elvoro-ltd

## What it is

A dependency-free MCP server (`server.mjs`, Node 24, stdio JSON-RPC 2.0,
protocol `2024-11-05`) exposing the exact shape the role asks for — a
connector over an AI social-media backend that ChatGPT, Claude and Grok can
call:

- `list_scheduled_posts` — list posts, optional status filter
- `draft_caption` — draft a caption + hashtags for a topic/platform/tone
- `schedule_post` — schedule a caption at an ISO 8601 time

## Verified

`node test.mjs` — exit 0, ALL CHECKS PASSED (2 Dec 2026, 15:52 IST):
initialize handshake, tools/list, draft_caption, schedule_post (stored as
post_003), list_scheduled_posts (2 scheduled), unknown tool returns isError.

## Honest limits (say these in the application, don't hide them)

- The backend is an in-memory mock with 2 seeded posts, not Elvoro's real API.
- No OAuth 2.1/PKCE flow yet — that is the first real-build step, against
  Elvoro's backend, with their credentials.
- No ChatGPT Apps SDK widget yet — the next step is the in-chat UI on top of
  these same three tools. No shipped ChatGPT/Claude/Grok app yet; this demo
  is the proof of the connector pattern, not a shipped integration.

## Next steps if Elvoro bites

1. Point the three tools at Elvoro's real REST API + OAuth PKCE login.
2. Add the ChatGPT app widget (Apps SDK) and the Claude/Grok connectors on
   the same tool surface. 3. Publish the demo repo (needs Hariom's tap —
   nothing pushed anywhere yet) and link it in the Himalayas application.
