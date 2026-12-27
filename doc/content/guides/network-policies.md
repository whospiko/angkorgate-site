---
title: Attendance Network Policies (Moved to AngkorHR)
description: Attendance policies, Wi-Fi IP CIDR allowlists, and GPS geofences have moved out of AngkorGate IAM into the standalone AngkorHR service.
order: 4
---

@note{type="info" title="Moved to AngkorHR"}
AngkorGate is strictly a pure **Identity & Access Management (IAM)** platform. Employee records, Attendance Policies, Wi-Fi/IP CIDR allowlists, GPS geofences, Schedules, and Leave Queue are out of scope for IAM and are now managed in the standalone **[AngkorHR](https://github.com/whospiko/angkorhr)** companion service, connected to AngkorGate via OAuth 2.0 / OIDC & Shared Users.
@end

This guide is kept for reference for teams migrating attendance policies to **AngkorHR**.

## Why `127.0.0.1` Can Be Blocked in Local Dev

When running AngkorGate locally (`http://localhost:4000` → `http://localhost:8080`), your browser connects to Core over the local loopback interface (`127.0.0.1`) rather than your machine's Wi-Fi LAN IP (for example, `192.168.0.x`). If an attendance policy only lists a LAN CIDR such as `192.168.0.1/24`, local clock-in tests from `localhost` will be rejected.

@note{type="info" title="Production & LAN behavior"}
In production behind Nginx/Caddy/Cloudflare (with `X-Forwarded-For` / `X-Real-IP` forwarded) or when staff access your LAN server from phones over Wi-Fi (`http://192.168.0.x:4000`), Core sees their real client or LAN IP.
@end

## Built-In Client IP Detection

AngkorGate provides both an API endpoint and a one-click Console button to inspect the exact normalized IP Core observes for your session:

@api{method="GET" path="/attendance-policies/client-ip"}
Returns the exact normalized client IP address that `angkorgate-core` sees for the authenticated request, making it straightforward to test attendance IP allowlists from `localhost` or behind proxies.
@end

## Testing an IP Allowlist Locally

@steps
### Open Attendance Policy Builder
Navigate to **Console → Attendance** (`http://localhost:4000/attendance`) and edit your attendance policy.

### Click "Detect Current IP"
Under the **Wi-Fi IP** allowlist field, click **Detect Current IP** (calls `GET /attendance-policies/client-ip`).

### Save and Test Clock-In
Add `127.0.0.1` alongside your office LAN CIDR (e.g., `192.168.0.1/24`) and click **Update Policy**. Local clock-in/out requests will now pass IP validation.
@end
