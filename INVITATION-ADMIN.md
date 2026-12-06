# Private graduation invitation admin

Open `/graduation/admin`. It is intentionally absent from the public menu.

## Local setup

Run `npm start` and open `http://localhost:3000/graduation/admin`. Choose your own password (at least 14 characters) and confirm it. The setup endpoint is available only in the explicitly configured local development server bound to loopback. There is no default password.

Local credentials and guest records are stored in `.invitation-admin/`, outside the public assets and ignored by Git. Passwords use salted scrypt hashes. Sign-in uses an HttpOnly, SameSite=Strict session cookie; HTTPS deployments also require Secure cookies. No admin credential is embedded in the React build.

## Netlify deployment

1. After local setup, run `node scripts/export-invitation-admin-env.mjs`.
2. Import the resulting private `.invitation-admin/netlify.env` into the Netlify site's environment variables. Both `INVITATION_ADMIN_PASSWORD_HASH` and `INVITATION_SESSION_SECRET` need the **Functions** scope. Alternatively, enter these two values privately in Netlify's environment settings.
3. Redeploy. The same password now signs in at `https://YOUR-SITE/graduation/admin`.

The deployed setup endpoint is disabled. If credentials are missing, administration stays locked. Local guests are not automatically uploaded: create real guests in the deployed admin so their records are stored in that site's Netlify Blobs store.

Netlify Blobs uses the private `graduation-private-invitations-v1` store with strong consistency. Guest data is never written into the public build or the repository. Do not place the password hash, signing secret, or private guest JSON in a `REACT_APP_` variable, `netlify.toml`, or a public asset.

## Inviting guests

Create a guest with a name, Instagram-style username, city selected through the geocoder, and preferred language. The link is `/graduation?invite=username`. Usernames are unique and fixed after creation so already-shared links and QR codes keep working. Names, cities, languages, and active status remain editable by the owner.

Copy the link, open it, or download the personalized invitation image. The image includes that guest's QR in its upper-left corner with a thin border. Deactivating a guest makes their link unavailable.

A personal link opens the ordinary invitation directly. Guest edits use a popup and persist server-side. Guests can update only their own name and city; administrative fields and other records remain inaccessible. Guest edits update the maps, distance, wishes sender, and download, and appear in the admin after Refresh.

Readable usernames are shareable invitation identifiers, not secret passwords. Anyone with a guest's link can open it and receive permission to edit that guest's name/city. The admin password is independent and is required to list or manage all guests.


## API

- `GET /api/invitations/auth`: sign-in/setup status only.
- `POST /api/invitations/auth/login`, `/logout`: password sign-in/session clearing.
- `POST /api/invitations/auth/setup`: explicitly enabled loopback development only.
- `GET/POST /api/invitations/guests`: administrator-only list/create.
- `PATCH /api/invitations/guests/:username`: administrator-only update/deactivate.
- `GET /api/invitations/guest/:username`: one active guest's public invitation; sets a scoped guest-edit cookie.
- `PATCH /api/invitations/guest/:username`: that guest's name/city only, requiring their scoped cookie.

Mutations require same-origin requests and JSON. Login attempts are throttled persistently. Cookie signatures, session expiry, optimistic writes, and uniqueness are checked on the server. All invitation responses are marked no-store.

References: https://docs.netlify.com/build/data-and-storage/netlify-blobs/ and https://docs.netlify.com/build/functions/environment-variables/
