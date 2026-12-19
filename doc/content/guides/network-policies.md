---
title: Attendance Network Policies
description: Configure Wi-Fi IP CIDR allowlists, GPS geofences, and client IP detection for AngkorGate Attendance when ERP and HR modules are enabled.
order: 4
---

When **Enable ERP & HR Modules** (`enableErpHrModules`) is active in **Settings → Content Management**, AngkorGate includes an **Attendance Policy Builder** under `/attendance` supporting **Multi-Tenant Workspace & Per-App Client Scoping (`appCode` vs Shared Global)**, multi-session clock-ins, **Wi-Fi / IP CIDR allowlists**, and **GPS geofences** (with an interactive Leaflet map picker). Per-app default policies automatically isolate clinic, hotel, or retail office rules while falling back to the Shared Global default when no app-specific policy is set.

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
