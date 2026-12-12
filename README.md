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

## ✦ XYOCK API Keys — Quick Start

> [!TIP]
> **Create your first XYOCK API key**
>
> 1. **Sign in** to [XYOCK](https://xyock.github.io/xyock/). API key management is available to signed-in accounts.
> 2. **Open API & Developers.** On a desktop or notebook, select the sparkling key icon in the sidebar. On a phone, open the menu and tap **API & Developers**.
> 3. Select **New API key**.
> 4. Enter a recognizable **Token name** (for example, `My website` or `Python project`).
> 5. Choose an expiration: **30 days, 90 days, 180 days, 1 year, or No expiration**.
> 6. Select **Create key**. XYOCK generates a key in this format: `xyock_` followed by 32 random uppercase letters, lowercase letters, and digits.
> 7. Copy the key or download its `.txt` file. Use the **eye** control to show or hide the value while the one-time creation panel is open.
>
> **Important:** The full key is displayed only immediately after creation. Copy it or download it before selecting **Done** or leaving the screen. XYOCK cannot reveal the original value again later.

### Manage existing keys

- The **Your keys** list shows each key's name, masked value, creation date, expiration date, last-used date (when available), and status.
- For safety, existing keys are never shown in full. The list shows only a masked key and its final four characters.
- Select **Revoke** to mark a key as revoked. Do not use a key after revoking it.
- Each account can have up to **5 active keys** at a time. Revoke an old key before creating another when the limit is reached.
- Available expiration periods are 30, 90, 180, and 365 days, or No expiration.

### Keep your API key private

- Treat the key like a password. Do not post it in public repositories, screenshots, chat messages, or issue reports.
- Do not embed it in public HTML, browser JavaScript, or a mobile app/APK. Anyone who can inspect those files could extract it.
- For server-side projects, store it in a private environment variable or a secrets manager.
- If you think a key has been exposed, revoke it and create a replacement.

> [!WARNING]
> **What works today:** XYOCK currently provides account-level API key creation and management (create, one-time reveal/hide, copy, download, list, and revoke).
>
> **What is not available yet:** These keys are not yet accepted by a public XYOCK inference/chat-completions endpoint. Third-party apps cannot use them to request AI responses yet. Usage metering and the proposed monthly/request/token limits shown in the dashboard are not enforced yet. The public API endpoint and quota enforcement will be announced separately when available.

---

## Overview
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
