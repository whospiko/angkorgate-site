# AngkorGate + Next.js App Router — AI Coding Agent Integration Playbook

> **How to use this file:** Drop this `.md` into your Next.js App Router repository (or give it directly to Claude Code, Cursor, Codex, Windsurf, or Antigravity) and say:
> *"Read `@angkorgate-nextjs.md` and integrate AngkorGate IAM authentication, sign-up, route protection, and RBAC into this Next.js project."*

---

## Agent Mission & Execution Rules

1. **Inspect first** before editing files:
   - Check `package.json` (Next.js version `14+`, `15`, or `16`; package manager `npm` / `pnpm` / `yarn` / `bun`).
   - Check whether the app uses `src/app/` + `src/middleware.ts` (or `src/proxy.ts` on Next.js 16+) or root `app/` + `middleware.ts` (`proxy.ts`).
   - Ask the user ONLY if the AngkorGate Base URL or Client ID (`appCode`) cannot be found in `.env*` and no default was specified.
2. **Never hallucinate APIs or violate client/server boundaries**:
   - Import browser hooks & React components (`AngkorGateProvider`, `useAngkorGate`, `useAuth`, `useUser`, `useSession`, `useRequireAuth`, `useAuthFetch`, `SignInButton`, `SignOutButton`, `SignedIn`, `SignedOut`, `AuthLoading`, `RedirectToSignIn`, `OidcCallback`, `Protect`, `UserButton`, `UserProfile`, `buildAuthorizationUrl`, `DEFAULT_OIDC_SCOPE`) from **`@angkorgate/nextjs`**.
   - Import server-only middleware & helpers (`angkorgateMiddleware`, `auth`, `currentUser`, `requireAuth`, `verifyAngkorGateRequest`, `withAngkorGateAuth`, `verifyAngkorGateToken`) strictly from **`@angkorgate/nextjs/server`**. Never import `@angkorgate/nextjs/server` inside `"use client"` files.
   - Never expose any `client_secret`, API key, or internal Docker URL in `NEXT_PUBLIC_*` environment variables.
3. **Preserve existing routes, styling, and auth-exempt endpoints** (e.g., `/api/health`, `/login`, `/callback`, public landing pages).
4. **Verify after edits** using `<pkg> run typecheck` (or `./node_modules/.bin/tsc --noEmit`) and `<pkg> run build`.

---

## Step 1: Console Prerequisites (Tell the Developer if Not Created Yet)

In AngkorGate Console (`/apps`), ensure a client application exists for this Next.js app (default preset: **`SPA / React`** with PKCE S256 enabled and no `client_secret` exposed to the browser):

- **Client ID (`appCode`)**: e.g. `my-nextjs-app`
- **Valid Redirect URIs**:
  - Dev: `http://localhost:3000/callback` (adjust port if app does not run on `3000`)
  - Prod: `https://your-app.com/callback`
- **Post-Logout Redirect URIs**:
  - Dev: `http://localhost:3000`
  - Prod: `https://your-app.com`
- **Web Origins (CORS)**:
  - Dev: `http://localhost:3000`
  - Prod: `https://your-app.com`
- **Allowed Scopes**: `openid`, `profile`, `email`, `roles`, `offline_access` (plus `permissions` if RBAC Mode is `CENTRALIZED`).
- **Self-Registration & Per-App Enrollment (AngkorGate `v0.7.0+`)**:
  - Configure `/apps/[code]` → **Settings → 4. Self-Registration & Default Role Assignment**:
    - Enable **Allow Self-Registration** & **Auto-Enroll in Application**
    - Pick the default role(s) assigned when users register from this app (`defaultRegisterRoles`)
    - Toggle **Require Email Verification** on/off based on onboarding flow.

---

## Step 2: Install Package & Configure `.env.local`

```bash
npm install @angkorgate/nextjs
```

Add environment variables to `.env.local` (and document keys with safe placeholders in `.env.example`, never committing real secrets):

```env
# Public browser URLs
# - Single-domain / single-container Docker: set both to the same URL
# - Optional v0.8.8 Multi-Subdomain: NEXT_PUBLIC_ANGKORGATE_URL=https://id.example.com (Core/OIDC),
#   NEXT_PUBLIC_ANGKORGATE_CONSOLE_URL=https://auth.example.com (Console auto-routes /register -> signin. and /account -> profile.)
NEXT_PUBLIC_ANGKORGATE_URL=http://localhost:8080
NEXT_PUBLIC_ANGKORGATE_CONSOLE_URL=http://localhost:4000
NEXT_PUBLIC_ANGKORGATE_CLIENT_ID=my-nextjs-app

# Optional: Internal server-to-server URL (Docker/K8s VPC) if SSR fetches differ from browser
# ANGKORGATE_URL=http://angkorgate-core:8080
```

---

## Step 3: Implement Required Files

### 1. Wrap Root Layout (`app/layout.tsx` or `src/app/layout.tsx`)

Note: If Next.js `RootLayout` is a Server Component, wrapping children directly with `AngkorGateProvider` from `@angkorgate/nextjs` (which is a client-marked provider) works out of the box:

```tsx
import { AngkorGateProvider } from "@angkorgate/nextjs";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <AngkorGateProvider
          clientId={process.env.NEXT_PUBLIC_ANGKORGATE_CLIENT_ID!}
          baseUrl={process.env.NEXT_PUBLIC_ANGKORGATE_URL!}
          consoleUrl={process.env.NEXT_PUBLIC_ANGKORGATE_CONSOLE_URL!}
          // Optional: set a unique cookiePrefix if co-hosted on localhost with other apps
          // cookiePrefix="myapp_oidc"
        >
          {children}
        </AngkorGateProvider>
      </body>
    </html>
  );
}
```

> **Note on `localhost` ports:** Browser cookies on `localhost` are shared across ports. `@angkorgate/nextjs` defaults to `angkorgate_oidc_*` cookies specifically to avoid colliding with AngkorGate Console's `angkorgate_token` cookie. If multiple custom Next.js apps run on `localhost`, give each app a distinct `cookiePrefix` in BOTH `<AngkorGateProvider cookiePrefix="...">` and server helpers (`angkorgateMiddleware({ cookiePrefix })`, `auth({ cookiePrefix })`, etc.).

### 2. Protect Routes via Middleware (`middleware.ts` / `src/middleware.ts`, or `proxy.ts` on Next.js 16+)

```ts
import { NextResponse } from "next/server";
import { angkorgateMiddleware } from "@angkorgate/nextjs/server";

export default angkorgateMiddleware({
  protectedRoutes: ["/dashboard/*", "/settings/*", "/admin/*"],
  publicRoutes: ["/", "/login", "/register", "/callback", "/api/health"],
  loginPath: "/login",
  callbackPath: "/callback",
  afterSignInPath: "/dashboard",
  // Optional granular gate after JWT verification + refresh rotation:
  afterAuth(auth, request) {
    if (
      auth.isAuthenticated &&
      request.nextUrl.pathname.startsWith("/admin") &&
      !auth.hasAnyRole(["ADMIN", "SUPER_ADMIN"])
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  },
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
```

> **Next.js 16 `proxy.ts` note:** If the project uses `proxy.ts` instead of `middleware.ts`, export `export const proxy = angkorgateMiddleware({ ... });` (or `export default`) along with `export const config = { ... }`.

### 3. OIDC Login & Sign-Up Triggers (`app/login/page.tsx` & Optional `app/register/page.tsx`)

- Standard Login (`/login`) triggers OIDC Authorization Code + PKCE:

```tsx
"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useAngkorGate } from "@angkorgate/nextjs";

export default function LoginPage() {
  const { signIn, error } = useAngkorGate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const redirectTo = params.get("redirect") || "/dashboard";
    if (!params.get("error")) {
      void signIn(redirectTo);
    }
  }, [signIn]);

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md space-y-4 rounded-xl border p-6 text-center">
          <h1 className="text-lg font-semibold">Sign-In Error</h1>
          <p className="text-sm text-red-500">{error}</p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => void signIn("/dashboard")}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white"
            >
              Try Again
            </button>
            <Link href="/" className="rounded-md border px-4 py-2 text-sm">
              Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6 text-sm">
      Redirecting to AngkorGate...
    </main>
  );
}
```

- Direct App Self-Registration link (enrolls user into `clientId` with app's `defaultRegisterRoles`):
  - **Option A (Hosted Register URL):** link users directly to `${consoleUrl}/register?app=${clientId}` (or `${signinUrl}/register?app=${clientId}` in multi-subdomain deployments).
  - **Option B (OIDC `screen_hint=signup` with PKCE):** pass `extraParams: { screen_hint: "signup" }` to `signIn({ redirectTo: "/dashboard", extraParams: { screen_hint: "signup" } })` (or `<SignInButton extraParams={{ screen_hint: "signup" }}>Create Account</SignInButton>`), or call `buildAuthorizationUrl({ baseUrl, clientId, redirectUri, scope: DEFAULT_OIDC_SCOPE, screenHint: "signup" })`. In `v0.8.8` multi-subdomain setups, Core redirects `screen_hint=signup` directly to `${SIGNIN_URL}/register?interaction=...`.

### 4. OIDC Callback Page (`app/callback/page.tsx`)

`AngkorGateProvider` automatically intercepts `?code=...&state=...` on the callback route, validates PKCE & ID token claims, sets cookies (`persistCookie = true`), and navigates to `redirectTo`. Your callback component renders loading/error feedback:

```tsx
"use client";

import Link from "next/link";
import { useAngkorGate } from "@angkorgate/nextjs";

export default function CallbackPage() {
  const { error } = useAngkorGate();

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md space-y-4 rounded-xl border p-6 text-center">
          <h1 className="text-lg font-semibold">Authentication Failed</h1>
          <p className="text-sm text-red-500">{error}</p>
          <Link
            href="/login"
            className="inline-block rounded-md bg-blue-600 px-4 py-2 text-sm text-white"
          >
            Back to Sign In
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6 text-sm">
      Completing sign-in...
    </main>
  );
}
```

### 5. Protecting Server Components (`app/dashboard/page.tsx`)

```tsx
import { requireAuth } from "@angkorgate/nextjs/server";
import { UserButton } from "@angkorgate/nextjs";

export default async function DashboardPage() {
  const { user, hasRole, hasPermission } = await requireAuth({
    loginPath: "/login",
    redirectTo: "/dashboard",
  });

  return (
    <main className="p-6 space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-neutral-500">
            Signed in as {user.name || user.email} ({user.roles.join(", ")})
          </p>
        </div>
        <UserButton showRoles />
      </header>

      {hasRole("ADMIN") && <p>Admin controls unlocked.</p>}
      {hasPermission("billing:read") && <p>Billing read permission granted.</p>}
    </main>
  );
}
```

### 6. Protecting API Route Handlers (`app/api/me/route.ts` or `app/api/items/route.ts`)

Supports OIDC Bearer JWTs, session cookies, and Scoped API Keys (`x-api-key: ag_live_...` — note that API keys resolve with `roles: ["DEVELOPER", "API_KEY"]` and `permissions: []`, so `anyRole`/`permission` guards apply to user or M2M JWTs):

```ts
import { NextResponse } from "next/server";
import { withAngkorGateAuth } from "@angkorgate/nextjs/server";

export const GET = withAngkorGateAuth(
  async (_request, { user, userId, hasPermission }) => {
    return NextResponse.json({
      userId,
      email: user.email,
      avatarUrl: user.picture ?? user.avatarUrl ?? null,
      roles: user.roles,
      canEdit: hasPermission("items:write"),
    });
  },
  {
    // Optional RBAC checks:
    // anyRole: ["ADMIN", "STAFF"],
    // permission: "items:read",
  }
);
```

### 7. Authenticated Fetch From Client Components

```tsx
"use client";

import { useAuthFetch } from "@angkorgate/nextjs";

export function ItemsLoader() {
  const authFetch = useAuthFetch();
  // Automatically attaches `Authorization: Bearer <accessToken>`
  const load = async () => {
    const res = await authFetch("/api/items");
    return res.json();
  };
  return <button onClick={() => void load()}>Load Items</button>;
}
```

---

## Verification Checklist for AI Agent

After completing integration:
1. Run `npx tsc --noEmit` — confirm 0 TypeScript errors.
2. Run `npm run build` — confirm production Next.js App Router build succeeds with no Server/Client boundary errors.
3. Summarize modified/created files, required `.env.local` keys, and the exact Client ID + Redirect URIs / Web Origins to configure in AngkorGate Console (`/apps`).
