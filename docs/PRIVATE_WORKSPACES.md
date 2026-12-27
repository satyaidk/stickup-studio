# Private workspaces

Private mode gives each provisioned account its own project library, recovery drafts, version history, Trash, uploads, and image-processing directory. The browser prompts for credentials before opening Studio. The API checks the same credentials independently and keeps workspace responses out of shared caches.

## Provision a workspace

1. Serve the site over HTTPS. For production, set `STUDIO_REQUIRE_AUTH=1`. This makes Studio unavailable when the account configuration is absent or invalid.
2. From the repository root, run `node scripts/create-workspace-account.mjs alice`. Run it in a private terminal. It prints a generated password and a one-account `STUDIO_ACCOUNTS` entry. Store the password in a password manager and share it only with the intended owner.
3. Set `STUDIO_ACCOUNTS` to a single JSON object in the deployment's environment settings. For multiple accounts, combine their entries in one object. Every key is the account name and every value is the generated digest. Use the generated passwords as-is. Server settings use digests only.
4. Restart or redeploy the service. In an unauthenticated browser session, request the home page and confirm you get a sign-in prompt. Sign in as two provisioned accounts and check that each library is empty or shows only its own projects.

The existing local mode remains available when both settings are unset. Use it on loopback or in a trusted private environment. Private mode uses browser HTTP authentication. Use separate browser profiles for separate accounts, or close the private-browsing session to end it. To rotate a password, generate a fresh password for the same account name, replace its digest, and restart. Use a fresh name for a different owner because account names identify storage.

## Storage and migration

Keep the existing persistent `STUDIO_DATA` volume. Each account uses `workspaces/account-<name>/` beneath it. The account directory holds the SQLite database, original uploads and normalized artwork together. Worker outputs stay scoped to this directory. Private mode leaves the legacy shared library at the root and will present an empty account library until the account creates a project or an administrator migrates data.

To migrate an existing shared library, first establish that one account is entitled to **all** its contents. Stop the service and back up the volume. Copy the root-level SQLite database and any associated SQLite sidecar files into that account's directory along with the root-level original uploads and normalized PNGs. Keep the root-level backup intact and check that the service user can write the new directory. Start in private mode, then reopen a project, check its drafts and versions, and export artwork. For shared data with multiple owners, explicitly assign and copy projects and their referenced assets rather than assigning the entire library to an arbitrary account.

Back up the complete persistent volume with writes stopped. Removing a digest disables that account and leaves its data available for recovery. Store deployment configuration and credentials separately from the data backup.
