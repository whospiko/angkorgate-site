# AngkorGate + React (Vite / SPA) — AI Coding Agent Integration Playbook

> **How to use this file:** Give this `.md` to your AI coding agent (Claude Code, Cursor, Codex, Windsurf, or Antigravity) and ask:
> *"Read `@angkorgate-react.md` and integrate AngkorGate OIDC authentication, route guards, sign-up, and RBAC into this React SPA."*

---

## Agent Mission & Execution Rules

1. Inspect `package.json`, bundler (`vite`, `rsbuild`, etc.), router (`react-router`, `@tanstack/react-router`, etc.), and existing auth code before editing.
2. Use **`@angkorgate/react`** (OIDC Authorization Code + PKCE S256 in browser — **no `client_secret`** ever stored in frontend code).
3. Never leak secrets or invent methods not exported by `@angkorgate/react`.
4. Verify with `tsc --noEmit` and `npm run build`.

---

## Step 1: Console Client Prerequisites

In AngkorGate Console → **Client Applications (`/apps`)**, create an **`SPA / React`** client (`isPublicClient: true`, `standardFlowEnabled: true`, `requirePkce: true`):
- **Client ID (`appCode`)**: e.g. `my-spa-app`
- **Valid Redirect URIs**: `http://localhost:5173/callback` (plus production URL)
- **Post-Logout Redirect URIs**: `http://localhost:5173`
- **Web Origins (CORS)**: `http://localhost:5173` (required by `clientBasedCORS` for browser `/oidc/token` requests)
- **Self-Registration (`v0.7.0+`)**: In `/apps/[code]` → **Settings → 4. Self-Registration & Default Role Assignment**, configure `registrationEnabled`, `emailVerificationRequired`, `autoAssignOnRegister`, and `defaultRegisterRoles`.

---

## Step 2: Install & Environment Variables

```bash
npm install @angkorgate/react
```

`.env.local` (Vite example):
```env
# Public Core/OIDC URL (e.g. https://id.example.com in v0.8.8 multi-subdomain, or https://auth.example.com in single-domain)
VITE_ANGKORGATE_URL=http://localhost:8080
# Console / Portal URL (Console automatically routes /register -> signin. and /account -> profile. when separated)
VITE_ANGKORGATE_CONSOLE_URL=http://localhost:4000
VITE_ANGKORGATE_CLIENT_ID=my-spa-app
```

---

## Step 3: Code Blueprint

### 1. Wrap App Root (`src/main.tsx` or `src/App.tsx`)

```tsx
import {
  AngkorGateProvider,
  AuthLoading,
  Protect,
  SignInButton,
  SignOutButton,
  SignedIn,
  SignedOut,
  UserButton,
  UserProfile,
  useAngkorGate,
} from "@angkorgate/react";

export function App() {
  // If using react-router / @tanstack/react-router inside a router wrapper,
  // pass `onNavigate={(path) => navigate(path, { replace: true })}` so callback redirects sync router state.
  return (
    <AngkorGateProvider
      clientId={import.meta.env.VITE_ANGKORGATE_CLIENT_ID}
      baseUrl={import.meta.env.VITE_ANGKORGATE_URL}
      consoleUrl={import.meta.env.VITE_ANGKORGATE_CONSOLE_URL}
    >
      <MainShell />
    </AngkorGateProvider>
  );
}

function MainShell() {
  const { user } = useAngkorGate();

  return (
    <div>
      <AuthLoading>
        <p>Checking session...</p>
      </AuthLoading>

      <SignedOut>
        <SignInButton />
        <SignInButton extraParams={{ screen_hint: "signup" }}>
          Sign Up (OIDC PKCE)
        </SignInButton>
        <a
          href={`${import.meta.env.VITE_ANGKORGATE_CONSOLE_URL}/register?app=${import.meta.env.VITE_ANGKORGATE_CLIENT_ID}`}
        >
          Create Account
        </a>
      </SignedOut>

      <SignedIn>
        <header>
          <span>{user?.name || user?.email}</span>
          <UserButton showRoles />
          <SignOutButton />
        </header>

        <Protect
          anyRole={["ADMIN", "MEMBER"]}
          fallback={<p>Insufficient role for this section.</p>}
        >
          <UserProfile showRoles showPermissions />
        </Protect>
      </SignedIn>
    </div>
  );
}
```

### 2. OAuth/OIDC Callback Handling
- `<AngkorGateProvider>` automatically detects `?code=...&state=...` on your `/callback` path, exchanges the PKCE code at `POST /oidc/token`, validates the RS256 ID token against `/oidc/jwks`, and navigates to `redirectTo` (via `onNavigate` if provided, or `window.history.replaceState`).
- Render `<OidcCallback />` (imported from `@angkorgate/react`) or check `const { error } = useAngkorGate()` on your `/callback` route so users see clear loading/error states.

### 3. Calling Protected Backend APIs

```tsx
import { useAuthFetch } from "@angkorgate/react";

const authFetch = useAuthFetch();
const res = await authFetch(`${import.meta.env.VITE_API_URL}/api/todos`);
```

`useAuthFetch()` injects `Authorization: Bearer <accessToken>` automatically (and refreshes expired tokens when `offline_access` is enabled).

---

## Verification Checklist
1. `npx tsc --noEmit` passes cleanly.
2. `npm run build` succeeds.
3. Confirm `.env.example` does NOT include any `clientSecret` or backend keys.
