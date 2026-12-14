---
title: Dual-Bot Live Telegram Alerts
description: Configure AngkorGate's live Dual-Bot Telegram Alerting (Login & Security Alert Bot + System Changes Bot) in Settings with AES-256-GCM encryption and zero server restarts.
order: 4
---

AngkorGate includes built-in **Dual-Bot Live Telegram Alerting**, allowing security and operations teams to stream authentication events and administrative mutations into separate Telegram bots, chats, or forum topics in real time—with **no `.env` edits** and **no server restarts or redeploys**.

@image{src="/images/console-telegram-alerts.png" alt="AngkorGate Console Environment and Providers Telegram Alerts tab showing Login & Security Alert Bot and System Changes Bot" expand}

## Dual-Bot Architecture

Splitting authentication telemetry and administrative mutations across two dedicated bots prevents high-volume sign-in notifications from burying critical configuration or RBAC changes:

| Bot Channel | Console Card Title | Event Sources | Triggered Events |
| --- | --- | --- | --- |
| **Bot 1 (`login`)** | **Login & Security Alert Bot** | `auth.service.ts`, `passkey.service.ts`, `passwordless.service.ts`, `oauth-login.service.ts` via `TelegramAlertService.notifyLogin()` | Login **Success** & **Failure** across **Password**, **MFA (TOTP & Backup Codes)**, **Passkey (WebAuthn)**, **Magic Link**, **Email/SMS OTP**, and **OAuth Social** |
| **Bot 2 (`audit`)** | **System Changes Bot (Create / Update)** | `AuditService.log()` → `TelegramAlertService.notifyAuditMutation()` | Resource and setting **CREATE**, **UPDATE**, and optional **DELETE / REVOKE** mutations across users, OIDC apps, roles, API keys, OAuth providers, and runtime settings |

### What Each Bot Sends

- **Login & Security Alert Bot (`login`)**: Dispatches `🟢 AngkorGate Login Success` or `🔴 AngkorGate Login Failed` HTML messages showing the authentication **Method**, **Provider** (for social OAuth), **Account** identifier, **User ID**, **Reason** (on failures such as invalid password, wrong OTP/MFA, or locked account), **IP**, **Device** (User-Agent truncated to `140` characters), and UTC **Time**.
- **System Changes Bot (`audit`)**: Classifies audit actions via `classifyMutationAction()` into `🟢 CREATE`, `🟡 UPDATE`, and `🗑️ DELETE` (covering `delete`, `remove`, `revoke`, `unassign`, `cancel`, `purge`, `terminate`, `disable`, and `deactivate`), while excluding login traffic, step-up challenges, `.requested` events, and `secret_revealed` entries so Bot 2 stays focused on structural mutations.
- **Non-Blocking Delivery**: All live alerts are dispatched asynchronously (fire-and-forget) with a `5000 ms` HTTP timeout (`AbortSignal.timeout(5000)`). If Telegram is unreachable, Core logs a warning and never blocks sign-in or audit persistence. Outbound sends are automatically skipped when `NODE_ENV=test`.

---

## Step-by-Step Bot Setup

@steps
### Create two bots with `@BotFather`
1. Open [@BotFather](https://t.me/BotFather) in Telegram and run `/newbot`.
2. Name the first bot (for example, **AngkorGate Login Alerts**) and copy its HTTP API token (`123456789:AAH...`).
3. Run `/newbot` a second time for your audit channel (for example, **AngkorGate System Changes**) and copy its token (`987654321:AAH...`).

### Add the bots to your target chats
- **Direct Message (1:1 alerts)**: Open each bot in Telegram and send `/start` so Telegram opens a chat session.
- **Group or Supergroup**: Add the bot(s) as members of the group. If your group restricts bots or messages, grant the bot permission to send messages.
- **Channel**: Add the bot as a **Channel Administrator** with the **Post Messages** permission enabled.

### Find your Chat ID (and optional Topic Thread ID)
- **Supergroups** use negative IDs prefixed with `-100` (for example `-1001234567890`). Standard groups use negative IDs (`-...`), private DMs use positive numeric user IDs, and public channels can also use `@channelusername`.
- **Quick way to verify Chat ID**: After sending a message in the group/DM where your bot is a member, inspect `https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getUpdates` in your browser or `curl` and copy the `chat.id` value (or copy a group message link `https://t.me/c/<digits>/...` and prepend `-100` to `<digits>`).
- **Optional Forum Topic Thread ID**: In a supergroup with **Topics** enabled, copy a link to any message inside the target topic (for example `https://t.me/c/1234567890/42/105` → `42`) and enter `42` as the **Topic Thread ID** (`message_thread_id`).

### Configure live in AngkorGate Console
Open **Console → Settings → Environment & Providers** (`/settings/environment`) and click **Telegram Alerts** in the left category rail (the badge shows `0/2 on`, `1/2 on`, or `2/2 on`).

1. Under **Login & Security Alert Bot**, toggle **Enable Login Bot** on, paste your Login Bot Token and **Login Chat ID** (plus optional **Topic Thread ID**), and choose whether to keep **Alert on Success** and **Alert on Failure** enabled.
2. Under **System Changes Bot (Create / Update)**, toggle **Enable Audit Bot** on, paste your Audit Bot Token and **Audit Chat ID** (plus optional **Topic Thread ID**), and choose whether to **Include Deletes**.
3. Click **Save Changes** in the top action bar or sticky bottom save bar. Changes persist to PostgreSQL/SQLite and take effect immediately with zero restart.

### Verify with Send Test Alert
Click **Send Test Alert** on each bot card header (`POST /system/runtime-config/test-telegram`). Core sends a formatted test message (`🔔 AngkorGate Test — Login Alert Bot` or `🛠️ AngkorGate Test — System Changes Bot`) and reports the Telegram API status inline.
@end

@note{type="warning" title="Save Changes before testing"}
If you edit a token, Chat ID, or Topic Thread ID, the card displays an amber banner: **`Unsaved edits detected — click Save Changes before sending a test alert.`** Always click **Save Changes** first—**Send Test Alert** reads saved settings from `RuntimeConfigService`.
@end

---

## Encryption, Masking & Step-Up Reveal

Both bot tokens (`TELEGRAM_LOGIN_BOT_TOKEN` and `TELEGRAM_AUDIT_BOT_TOKEN`) are treated as runtime secrets in `RuntimeConfigService`:

- **AES-256-GCM At-Rest Encryption**: Tokens saved through **Settings → Environment & Providers** are encrypted in PostgreSQL/SQLite using `MFA_ENCRYPTION_KEY`.
- **Masked API Responses & `Token Saved` Badge**: `GET /system/runtime-config` never returns plaintext tokens; it masks them as `••••••••` and marks `hasSecret: true`, displaying a `Token Saved` badge in the Console card header. Leaving the token field blank when updating a Chat ID or toggle preserves the existing encrypted token.
- **5-Minute Step-Up ("Sudo") Reveal**: Clicking the reveal eye icon on a saved token calls `GET /system/runtime-config/:key/reveal`, which enforces `StepUpService.assertVerified()` (Password, Passkey, TOTP, or Email OTP) and logs a `system.runtime_config.secret_revealed` audit entry.

---

## Complete Reference: 11 `TELEGRAM_*` Runtime Keys

All 11 keys live under the `telegram` category in `angkorgate-core/src/system/runtime-config.constants.ts` and can also be pre-seeded via environment variables when no database override is set:

| Runtime Key | Console UI Label | Type | Default | Secret | Purpose |
| --- | --- | --- | --- | --- | --- |
| `TELEGRAM_LOGIN_BOT_ENABLED` | `Enable Login Bot` | `boolean` | `false` | No | Enables real-time login success/failure alerts from Bot 1 |
| `TELEGRAM_LOGIN_BOT_TOKEN` | `Login Bot Token` | `password` | `""` | **Yes** | `@BotFather` token for Bot 1 (encrypted with AES-256-GCM) |
| `TELEGRAM_LOGIN_CHAT_ID` | `Login Alert Chat / Group ID` (`Login Chat ID`) | `text` | `""` | No | Target user ID, group/supergroup ID (`-100...`), or `@channel` |
| `TELEGRAM_LOGIN_THREAD_ID` | `Topic Thread ID` | `text` | `""` | No | Optional positive integer `message_thread_id` for Forum topics |
| `TELEGRAM_LOGIN_ALERT_SUCCESS` | `Alert on Success` | `boolean` | `true` | No | Notify on successful logins (Password, MFA, Passkey, Passwordless, OAuth) |
| `TELEGRAM_LOGIN_ALERT_FAILURE` | `Alert on Failure` | `boolean` | `true` | No | Notify on failed logins (bad password, wrong OTP/MFA, locked/disabled account) |
| `TELEGRAM_AUDIT_BOT_ENABLED` | `Enable Audit Bot` | `boolean` | `false` | No | Enables real-time system mutation alerts from Bot 2 |
| `TELEGRAM_AUDIT_BOT_TOKEN` | `Audit Bot Token` | `password` | `""` | **Yes** | `@BotFather` token for Bot 2 (encrypted with AES-256-GCM) |
| `TELEGRAM_AUDIT_CHAT_ID` | `System Changes Chat / Group ID` (`Audit Chat ID`) | `text` | `""` | No | Target user ID, group/supergroup ID (`-100...`), or `@channel` |
| `TELEGRAM_AUDIT_THREAD_ID` | `Topic Thread ID` | `text` | `""` | No | Optional positive integer `message_thread_id` for Forum topics |
| `TELEGRAM_AUDIT_INCLUDE_DELETE` | `Include Deletes` | `boolean` | `true` | No | Also alert on delete, revoke, unassign, and cache purge actions |

---

## Secret Scrubbing & HTML Escaping

Before Bot 2 formats `newValue` metadata into a Telegram message, `sanitizeTelegramDetails()` applies strict sanitization:

- **Sensitive Key Filtering**: Any field matching `/(password|secret|token|apiKey|privateKey|mfaSecret|hash|rawKey|backupCodes)/i` is stripped completely before formatting.
- **Size Bounds**: Only primitive values (or arrays of up to 8 items) are included, capped at **6 key-value pairs** per alert and **120 characters** per value.
- **HTML Escaping**: `escapeTelegramHtml()` escapes `&`, `<`, and `>` across all dynamic values before sending with `parse_mode: "HTML"`.

---

## Testing via REST API (`test-telegram`)

Administrators with `app:write` permission can trigger test alerts programmatically via Core's runtime-config endpoint:

```bash
curl -X POST http://localhost:8080/system/runtime-config/test-telegram \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"channel":"login"}'
```

Set `"channel": "audit"` to test the System Changes Bot.

---

## Troubleshooting

| Symptom / Error | Cause | Resolution |
| --- | --- | --- |
| `Telegram API rejected message: Bad Request: chat not found` | Bot is not in the group/channel, user never started a DM, or `-100` supergroup prefix is missing | Send `/start` to the bot for DMs, add the bot to the group/channel, or verify the `-100...` ID via `getUpdates`. |
| `Bad Request: not enough rights to send text messages` or `CHAT_WRITE_FORBIDDEN` | Bot lacks posting permissions in a channel or restricted group | Promote the bot to **Administrator** with **Post Messages** in channels, or allow bots to send messages in group permissions. |
| `Bad Request: message thread not found` | Forum `Topic Thread ID` points to a deleted topic or a non-forum group | Clear **Topic Thread ID** for normal groups, or verify the exact topic ID in a Topics-enabled supergroup (`https://t.me/c/<group>/<threadId>/<msgId>`). |
| `Unsaved edits detected` or test alert uses old Chat ID / Token | Changes were typed in the form but not yet saved to Core | Click **Save Changes** first, then click **Send Test Alert**. |
| `Login Alert Bot Token is not configured yet` | Token has not been saved yet (or was reset) | Paste the `@BotFather` token, click **Save Changes**, confirm the `Token Saved` badge appears, then test. |
| Want to test or adjust Mail/SMS alongside Telegram? | Other delivery channels live in the same blade | Switch between **Email**, **SMS**, and **Telegram Alerts** in **Settings → Environment & Providers** (`/settings/environment`). See [Environment & Runtime Config](/installation/environment-and-runtime/). |

@image{src="/images/console-environment.png" alt="AngkorGate Console Environment & Providers blade in Microsoft Entra Admin Center layout" expand}
