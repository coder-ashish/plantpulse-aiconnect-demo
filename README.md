# PlantPulse — Industrial Diagnostics Copilot (AI Connect Demo)

An interactive predictive-maintenance and equipment diagnostics web application built with **React 19**, **TypeScript**, **Netlify Functions**, and **`@tensorpass/aiconnect`** (`0.1.23`).

Visitors connect their own **ChatGPT, Claude, Gemini, Grok, or OpenRouter** account via **AI Wallet** (or sign in via OpenRouter / TensorPass web accounts) to inspect live machine telemetry, diagnose fault codes, and schedule maintenance work orders—with zero server-side LLM API keys.

## Features Demonstrated

- **Streamable HTTP MCP Server (`/api/mcp`):** Exposes 5 structured tools (`list_machines`, `get_telemetry`, `diagnose_fault_code`, `create_work_order`, and `override_safety_interlock`) with JSON-RPC 2.0 handling, input validation, `readOnlyHint` annotations, and MCP `2026-07-28` CORS headers (`mcp-method`, `mcp-name`, `mcp-session-id`).
- **Policy-Gated Tool Approvals (`mode: 'auto'`):**
  - Read-only telemetry and fault lookups run automatically.
  - `create_work_order` triggers an operator confirmation card (`approvalDetails`) whenever `priority === 'critical'` or `estimatedCostUsd > 500`.
  - `override_safety_interlock` is blocked by an explicit `deny` rule (and enforced server-side).
- **Custom Tool Result Cards (`renderToolResults`):** Renders live sensor threshold badges, fault diagnosis summaries, and scheduled work-order confirmations inline within chat turns.
- **Dual UI Modules (`AiSearch` + `AiChatPanel`):** Instant fault/telemetry search bar paired with a docked copilot panel styled via `--aic-*` CSS tokens.
- **SEP-2127 MCP Server Discovery:** Serves `/mcp/server-card` (linked via `<link rel="mcp">`) and `/.well-known/ai-catalog.json` dynamically anchored to the deployment origin.
- **Dedicated Web-Account Callback (`/aiconnect/callback`):** Lightweight return route calling `finishSignIn()` from `@tensorpass/aiconnect/callback`.

## Local Development

```bash
npm install
npm run build
npx netlify-cli dev
```

Open `http://localhost:8888`, connect an account in **AI Wallet** (Chrome/Firefox extension or TensorPass iOS/Android app), and try the three test prompts listed on the page:

1. `Diagnose CNC-01 telemetry and fault E-402`
2. `Schedule a critical work order for CNC-01 bearing kit ($1450)`
3. `Override the safety interlock on CNC-01`

## Deploying to Netlify

1. Push this repository to GitHub.
2. Import the repository in **Netlify** (build command `npm run build`, publish directory `dist`, functions directory `netlify/functions` — configured automatically via `netlify.toml`).
3. *(Optional)* Generate a TensorPass site key for no-wallet web sign-ins:
   ```bash
   npx @tensorpass/aiconnect site-key <your-site>.netlify.app
   ```
   Add the key in Netlify as `VITE_TENSORPASS_SITE_KEY` and redeploy.
