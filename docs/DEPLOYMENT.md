# Run Studio with Python

For GitHub deployment, volume permissions, verification and rollback, follow the [Railway guide](RAILWAY.md).
Use one Docker host for the Next.js app and its local Python worker. The Dockerfile installs Node 24, Python 3.11, DejaVu fonts, Pillow, NumPy and headless OpenCV. The API calls the worker for upload, design, detection, mask edits, previews and exports. Both processes use /data for images and the SQLite database.

From the repository root run `docker compose up -d --build`. Open http://127.0.0.1:3000. Compose keeps the studio-data volume across container replacements. Back up the volume with the service stopped. Deleting the volume deletes the projects and source artwork.

On a managed container host, use the root Dockerfile, one replica and a persistent disk mounted at /data writable by UID 1000. Route traffic to the port in PORT (default 3000). Keep the original Host header through the proxy. Restrict access to trusted users because the local project library is shared. Point the site to this deployment after validating it. Existing serverless temporary files are not automatically migrated.

A Next.js-only serverless deployment does not run this Dockerfile. Its Sharp upload path alone cannot provide Python tools. A separate Python function would need shared asset storage and a different invocation mechanism.

Project Trash uses an additive SQLite table in the existing data directory. Keep database and artwork backups together. A rollback to a build that predates Trash can show trashed projects in the saved list again. Restrict access to trusted users because all users of a deployment can alter the shared library.

Rebuild the image when upgrading to PDF finishing. The existing Docker build installs ReportLab through the worker requirements file. Image work runs asynchronously with two active workers and eight waiting jobs per Next.js process. Keep upstream timeouts above the app's 45-second work deadline.

For a public deployment, enable [private workspaces](PRIVATE_WORKSPACES.md) with `STUDIO_REQUIRE_AUTH=1` and `STUDIO_ACCOUNTS`. Keep the existing persistent volume and migrate legacy data explicitly before exposing it to an account.

For private deployments, use `/healthz` as the unauthenticated readiness endpoint. It checks server access configuration and writable workspace directories. Exercise the Python worker with a real export as part of staging verification.
