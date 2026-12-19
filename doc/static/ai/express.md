# AngkorGate + Express API — AI Coding Agent Integration Playbook

> **How to use this file:** Give this `.md` to your AI coding agent and say:
> *"Read `@angkorgate-express.md` and wire AngkorGate Bearer JWT, API Key, RBAC, and HMAC webhook verification into this Express API."*

---

## Agent Mission & Execution Rules

1. Inspect `package.json`, TypeScript/ESM config, and `express` entry file before editing.
2. Use **`@angkorgate/express`** with local JWKS verification (`useJwks: true`) for fast offline RS256 validation.
3. Capture `req.rawBody` BEFORE JSON parsing on any webhook endpoint using `ag.webhook(...)`.
4. Verify with `tsc --noEmit` and existing tests/build.

---

## Step 1: Install & Environment Variables

```bash
npm install @angkorgate/express
```

`.env`:
```env
ANGKORGATE_URL=http://localhost:8080
# Optional (only needed for M2M client_credentials or RFC 7662 introspection):
# ANGKORGATE_CLIENT_ID=my-express-api
# ANGKORGATE_CLIENT_SECRET=your-secret
# ANGKORGATE_WEBHOOK_SECRET=whsec_...
```

---

## Step 2: Code Blueprint (`src/app.ts` / `src/index.ts`)

```ts
import express from "express";
import { createAngkorGateExpress } from "@angkorgate/express";
import { hasAnyRole, hasPermission, resolveRbacMode } from "@angkorgate/sdk";

const app = express();

// IMPORTANT: preserve rawBody for HMAC-SHA256 webhook verification
app.use(
  express.json({
    verify: (req, _res, buf) => {
      (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
    },
  })
);

const ag = createAngkorGateExpress({
  baseUrl: process.env.ANGKORGATE_URL || "http://localhost:8080",
  useJwks: true,
  webhookSecret: process.env.ANGKORGATE_WEBHOOK_SECRET,
});

// Public health check
app.get("/health", (_req, res) => res.json({ status: "ok" }));

// Authenticated user profile (accepts OIDC JWT or x-api-key: ag_live_...)
app.get("/me", ag.auth, (req, res) => {
  res.json({ user: req.authUser });
});

// Role-guarded endpoint
app.get("/admin", ag.auth, ag.requireRole("ADMIN"), (_req, res) => {
  res.json({ ok: true });
});

// Permission-guarded endpoint (supports centralized RBAC mode & wildcards)
app.post(
  "/records",
  ag.auth,
  ag.requirePermission("records:write"),
  (req, res) => {
    res.status(201).json({ createdBy: req.authUser?.id });
  }
);

// Dual-Mode RBAC helper (supports both APP_LOCAL and CENTRALIZED apps)
app.get("/reports", ag.auth, (req, res) => {
  const user = req.authUser;
  const allowed =
    resolveRbacMode(user) === "CENTRALIZED"
      ? hasPermission(user, "reports:read")
      : hasAnyRole(user, ["ADMIN", "MANAGER"]);
  if (!allowed) return res.status(403).json({ error: "Forbidden" });
  return res.json({ data: [] });
});

// Verified HMAC Webhook Receiver
app.post(
  "/webhooks/angkorgate",
  ag.webhook({
    onEvent: async (event, _req, res) => {
      console.log("Verified webhook:", event.event, event.data);
      res.json({ received: true });
    },
  })
);
```

---

## Verification Checklist
1. `npx tsc --noEmit` & build pass with 0 errors.
2. Protected routes reject unauthenticated calls with `401` and unauthorized roles/permissions with `403`.
3. `rawBody` capture middleware runs before webhook routes.
