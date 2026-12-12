<div align="center">

# XYOCK(made with vibe coding)

**A focused AI workspace for learning, writing, and building code.**

<p align="center">
  <a href="https://xyock.github.io/xyock/">
    <img src="https://raw.githubusercontent.com/xyock/xyock/main/assets/xyock-badge.svg" alt="xyock official badge" width="260">
  </a>
</p>

**Badge embed code**

```html
<a href="https://xyock.github.io/xyock/">
  <img
    src="https://raw.githubusercontent.com/xyock/xyock/main/assets/xyock-badge.svg"
    alt="xyock official badge"
    width="260"
  >
</a>
```


[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open-7AE5B3?style=for-the-badge&logo=github)](https://xyock.github.io/xyock/)
[![Repository](https://img.shields.io/badge/GitHub-xyock%2Fxyock-181717?style=for-the-badge&logo=github)](https://github.com/xyock/xyock)
[![Latest Release](https://img.shields.io/badge/Latest%20Release-V.0.2-9B8CFF?style=for-the-badge&logo=github)](https://github.com/xyock/xyock/releases/latest)

An AI-powered chat interface that combines code assistance, conversational context, saved preferences, and a lightweight learning experience in one place.
search url: https://xyock.github.io/xyock/help.html
for more info and help

</div>

---

## Overview

XYOCK is a browser-based AI assistant designed to help with programming tasks, explain technical concepts, and maintain useful context across conversations. The interface is intentionally lightweight and uses a dark, distraction-free design.

The application is backed by a Supabase Edge Function, which forwards requests to an AI model gateway. This keeps provider credentials out of the browser.

## Features

- **AI chat** — Ask questions, explore ideas, and get help with programming.
- **Code assistance** — Request code in supported languages and work with code-focused responses.
- **Conversation context** — Recent messages can be included with a new request so follow-up questions make sense.
- **Remember preferences** — Explicit preference requests can be saved in browser storage and included in later AI prompts. A new preference replaces the previous saved preference.
- **Secret Chat mode** — A password gate opens a separate chat session that is excluded from the app's normal conversation-history saving flow.
- **Conversation history** — Start new chats and revisit saved conversations when signed in and supported by the configured backend.
- **AI learning terms** — Explore built-in AI terminology and related explanations.
- **GitHub tools** — Access repository-oriented workflows exposed by the application.
- **Model selection** — Choose from the model options configured in the application.
- **API key management** — Signed-in users can create, reveal or hide, copy, download, list, and revoke personal `xyock_` keys.

## XYOCK API keys

The **API & Developers** area currently provides account-level API key management:

- Keys use the `xyock_` prefix followed by 32 cryptographically random alphanumeric characters.
- Each key can be named and given an expiration of 30, 90, 180, or 365 days.
- Up to five active keys are allowed per account.
- The full key is shown only once after creation. The database stores its SHA-256 hash and the final four characters, not the plaintext key.
- Existing keys can be listed with masked values and revoked. The creation dialog also supports showing or hiding, copying, and downloading the newly created key.

**Important:** this is currently an API-key management feature, not a public inference API. A third-party application cannot yet use these keys to call a documented XYOCK chat-completions endpoint. Usage metering and fixed request/token quotas are not implemented by this key-management function.

## Downloads

Native installer downloads are maintained separately from the source release:

- [Windows, macOS, Linux, and Android installers](https://github.com/xyock/xyock/releases/tag/app-downloads)
- [XYOCK download center](https://xyock.github.io/xyock/download.html)

## Live application

**[Launch XYOCK](https://xyock.github.io/xyock/)**

The site is deployed with GitHub Pages. The frontend is served as a static web application; AI requests are handled by the configured backend function.

## Architecture

```text
Browser
  |
  |  Chat messages and optional attachments
  v
XYOCK frontend (xyock.html)
  |
  |  HTTPS request
  v
Supabase Edge Function: xyock-ai
  |
  |  Server-side request
  v
Kilo AI Gateway
  |
  v
Configured language model
```

### Main components

| Component | Responsibility |
| --- | --- |
| GitHub Pages | Hosts the static frontend |
| `xyock.html` | Chat interface, client-side features, and request handling |
| Supabase Auth / Database | Authentication and persistent application data, where configured |
| Supabase Edge Function (`xyock-ai`) | Receives AI requests and calls the model gateway |
| Kilo AI Gateway | Routes requests to the selected model |

The default model and available alternatives are configured in the frontend. The deployed Edge Function is responsible for communicating with the model gateway.

## Technology

- HTML, CSS, and JavaScript
- [Supabase](https://supabase.com/) — backend services and Edge Functions
- [Kilo AI](https://kilo.ai/) — model gateway
- [GitHub Pages](https://pages.github.com/) — static hosting

## Development and deployment

### Frontend

1. Clone the repository:

   ```bash
   git clone https://github.com/xyock/xyock.git
   cd xyock
   ```

2. Open `xyock.html` in a browser for local UI work, or serve the repository with a local static web server.
3. Configure the frontend's Supabase project settings to point to your own project before deploying your own instance.
4. Publish the frontend using GitHub Pages or another static hosting provider.


### Local code editor and runner (macOS)

The repository includes a local editor server and a Piston-backed code runner. It is separate from the hosted chat page and binds only to loopback addresses on your Mac.

1. Install and open Docker Desktop, and make sure Python 3 is available.
2. From the repository folder, run:

   ```bash
   chmod +x start-xyock.command
   ./start-xyock.command
   ```

3. The launcher starts Piston, installs the available runtimes, starts the local server, waits for its health check, and then opens the editor at `http://127.0.0.1:8000/`.

The first runtime installation can take a while. Keep the terminal window open while using the local runner. Source code is sent to the local Piston container for execution; do not run code you do not trust.

### Backend

The Edge Function sources are under `supabase/functions/`, migrations are under `supabase/migrations/`, and per-function authentication settings are in `supabase/config.toml`.

For the linked project, check the migration list before applying database changes. Deploy the local functions with the Supabase CLI after linking the project:

```bash
supabase login
supabase link --project-ref lhbdijxjnqbzmrvrvrkr
supabase migration list
supabase db push
supabase functions deploy
```

The `supabase-connect` and `decide` functions have platform JWT verification disabled because their callback and approval links do not carry a Supabase user JWT; their handlers validate OAuth state or one-time approval tokens. The `xyock-ai` and `github-actions` functions keep platform verification enabled, with additional checks inside the handlers.

The AI endpoint is deployed as a Supabase Edge Function named `xyock-ai`.

For a separate deployment:

1. Create a Supabase project.
2. Deploy the `xyock-ai` Edge Function.
3. Configure the model-gateway endpoint and API credential as server-side secrets in Supabase.
4. Configure the frontend to use your Supabase project URL and the deployed function endpoint.
5. Confirm that authentication, database policies, and function access rules match your deployment.

**Never put a private model-gateway API key or Supabase service-role key in frontend JavaScript.** Use server-side secrets and appropriate Row Level Security policies.

> This repository is configured for the linked Supabase project. For a separate project, review the OAuth credentials, GitHub App settings, model-gateway secrets, Auth settings, and database schema before deploying.

## Privacy and security notes

- **Remembered preferences** are stored in the current browser's `localStorage`. They are not cloud-synced, do not automatically transfer to another browser or device, and can be lost if browser site data is cleared.
- **Secret Chat is not end-to-end encrypted.** Its password gate is a client-side access step, not cryptographic protection. Do not enter passwords, financial details, or other highly sensitive information. Requests sent to the AI backend may be processed by the configured model provider.
- **Conversation history** depends on the configured authentication and database policies.
- Treat AI-generated code and explanations as suggestions; review and test them before use.

## Releases

Published source releases use the mystery-style version label **✦ XYOCK V.0.2 ✦**. The Git tag remains `V.0.2` for a stable, sortable version identifier.

- [Latest release](https://github.com/xyock/xyock/releases/latest)
- [All releases](https://github.com/xyock/xyock/releases)

## Project status

XYOCK is an actively evolving project. Some integrations and account workflows may be experimental or depend on the maintainer's backend configuration. Availability can change as the project develops.

## Contributing

Bug reports, feature suggestions, and pull requests are welcome.

When reporting an issue, include:
- What you expected to happen
- What actually happened
- Steps to reproduce the issue
- Browser and operating-system details, when relevant

## License

No license is currently specified in this repository. Unless a license is added, the default copyright rules apply and reuse is not automatically permitted.

---

<div align="center">

**XYOCK** · Build, learn, and create with AI.

</div>
---

<div align="center">

<details>
  <summary>🌐 Languages / 언어 선택</summary>

  <p>
    <a href="./README.md">🇺🇸 English</a> ·
    <a href="./README.ko.md">🇰🇷 한국어</a> ·
    <a href="./README.ja.md">🇯🇵 日本語</a> ·
    <a href="./README.zh-CN.md">🇨🇳 简体中文</a>
  </p>
  <p>
    <a href="./README.es.md">🇪🇸 Español</a> ·
    <a href="./README.fr.md">🇫🇷 Français</a> ·
    <a href="./README.de.md">🇩🇪 Deutsch</a> ·
    <a href="./README.pt-BR.md">🇧🇷 Português (Brasil)</a>
  </p>
</details>

</div>
