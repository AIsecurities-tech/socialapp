# Social sign-in setup

Google, Facebook, and Outlook sign-in are fully implemented. They stay switched
off until you add credentials, because a button that cannot complete a sign-in is
worse than no button.

The login screen reads `GET /api/auth/oauth/providers` and renders each provider
as enabled or disabled based on what is actually configured, so you get immediate
feedback as you fill these in.

---

## 1. Set the redirect base URL

```dotenv
OAUTH_REDIRECT_BASE_URL=http://localhost:3000
```

Every provider's redirect URI is derived from it:

```
<OAUTH_REDIRECT_BASE_URL>/api/auth/oauth/<provider>/callback
```

So for local development, register exactly these:

| Provider | Redirect URI to register |
|---|---|
| Google | `http://localhost:3000/api/auth/oauth/google/callback` |
| Facebook | `http://localhost:3000/api/auth/oauth/facebook/callback` |
| Outlook | `http://localhost:3000/api/auth/oauth/microsoft/callback` |

In production set `OAUTH_REDIRECT_BASE_URL` to your HTTPS origin and register the
same paths there. The value must have no trailing slash.

---

## 2. Google

1. Google Cloud Console → **APIs & Services → Credentials**.
2. **Create credentials → OAuth client ID → Web application**.
3. Under **Authorised redirect URIs** add the Google URI from the table above.
4. Copy the client ID and secret:

```dotenv
AUTH_GOOGLE_CLIENT_ID=...apps.googleusercontent.com
AUTH_GOOGLE_CLIENT_SECRET=...
```

No API enablement is needed — scopes are `openid email profile`, which every
OAuth client has.

---

## 3. Facebook

1. Meta for Developers → your app → **Use cases → Authentication** (or add the
   **Facebook Login** product).
2. **Facebook Login → Settings → Valid OAuth Redirect URIs**: add the Facebook
   URI from the table above.
3. Confirm the app requests `email` and `public_profile`.

```dotenv
AUTH_FACEBOOK_CLIENT_ID=<App ID>
AUTH_FACEBOOK_CLIENT_SECRET=<App Secret>
```

Two Facebook-specific notes:

- While the app is in development mode only listed testers can sign in. Email
  permission needs App Review before public use.
- Facebook accounts can exist without an email. If Facebook returns no address,
  sign-in is refused with an explanation rather than creating an account we
  cannot identify.

---

## 4. Outlook / Microsoft

1. Azure Portal → **Microsoft Entra ID → App registrations → New registration**.
2. **Supported account types**: choose *Accounts in any organizational directory
   and personal Microsoft accounts* to cover both Outlook.com and work accounts.
3. **Redirect URI**: platform *Web*, with the Microsoft URI from the table above.
4. **Certificates & secrets → New client secret**.

```dotenv
AUTH_MICROSOFT_CLIENT_ID=<Application (client) ID>
AUTH_MICROSOFT_CLIENT_SECRET=<secret value, not the secret ID>
AUTH_MICROSOFT_TENANT=common
```

`AUTH_MICROSOFT_TENANT` accepts `common` (personal + work), `organizations`
(work only), `consumers` (personal only), or a specific tenant GUID.

**Email verification caveat.** Microsoft only proves ownership of an address when
it includes the `xms_edov` claim. Without that claim the address is treated as
unverified, which means it will not auto-link to an existing account. To get the
claim, add the optional claim `xms_edov` to the ID token in
**Token configuration**. Without it, Outlook sign-in still works for *new*
accounts and for already-linked accounts.

---

## 5. Restart and verify

```powershell
# next.config.js reads .env only at startup
npm run dev:web

powershell -NoProfile -File scripts/probe-social-signin.ps1
```

The probe reports which providers are configured, checks the authorize redirect
is well-formed, and confirms the CSRF and PKCE defences reject tampering.

---

## How accounts are matched

In this order:

1. **Provider subject already linked** → sign in as that user. The link is keyed
   on the provider's immutable subject id, so it survives the user changing their
   email at the provider.
2. **Provider asserts a verified email matching an existing account** → link the
   provider to that account and sign in.
3. **Provider asserts a verified email with no existing account** → create the
   user, workspace, owner membership, FREE subscription, credit grant, and first
   brand in one transaction, exactly as password signup does. Subject to the
   `client.self_serve_signup` feature flag.
4. **No email, or an unverified email** → refused, with a message telling the
   person to use their password instead.

Step 4 is the important one. Auto-linking on an unproven address is a standard
account-takeover route: whoever can register `you@example.com` at any provider
would otherwise inherit the matching local account.

---

## What is enforced

| Control | How |
|---|---|
| CSRF on the callback | `state`, compared in constant time |
| Code interception | PKCE `S256` challenge and verifier |
| ID token replay | `nonce`, checked against the flow cookie |
| Token forgery | Signature verified against the issuer's JWKS, plus `aud` and `iss` |
| Flow tampering | Flow cookie is HMAC-signed, HttpOnly, and single use |
| Stale flows | 10-minute TTL |
| Open redirect | Post-login destination must be a same-origin relative path |
| Facebook token replay | `appsecret_proof` binds Graph calls to the app secret |
| Lockout | The last remaining sign-in method cannot be disconnected |
| Disabled accounts | Refused before a session is issued |

Every sign-in, link, unlink, and social signup writes an `AuditLog` row.

---

## Managing connections

**Dashboard → Settings → Security** lists connected providers with when each was
linked and last used, and allows disconnecting — except the last remaining method.

An account created through a social sign-in has no password. Because this
deployment has no email provider, it cannot receive a reset link, so the social
connection is genuinely its only way in. That is why the guard exists.
