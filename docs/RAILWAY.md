# Deploy Stickup Studio on Railway

Deploy the repository directly from GitHub as **one Docker service with one persistent volume**. You need a Railway workspace with permission to deploy services and attach storage, plus GitHub access to the repository. Railway builds the container. No local Docker installation, separate Python service or database subscription is required.

## Select the code

1. In Railway, create a project and choose **Deploy from GitHub repo**. Grant the Railway GitHub app access to `satyaidk/stickup-studio`.
2. Select `stage` for the staging service and `prod` for production. Check the selected commit includes the root Dockerfile. Use separate services and volumes so test writes stay out of the production library.
3. Use the repository root. Check the build logs show Dockerfile detection. Leave build and start overrides empty. The image installs Node 24, Python 3.11, Pillow, NumPy, headless OpenCV and DejaVu fonts. The Docker command binds Next.js to all interfaces and reads Railway's PORT. The local npm start script binds to loopback.

## Attach storage before uploading

In the project canvas, add a volume to the application service and mount it at **/data**. Apply the changes. Use one instance. Railway volumes do not support replicas, and redeployments can cause brief downtime.

| Setting | Where it comes from | Purpose |
| --- | --- | --- |
| STUDIO_DATA=/data | Dockerfile | Original files, PNGs and studio.db with projects, drafts and versions |
| STUDIO_PYTHON=/opt/studio/bin/python | Dockerfile | Python worker environment |
| NODE_ENV=production | Dockerfile | Production Next.js |
| PORT | Railway | HTTP listener |

Remove stale overrides from other hosts. Leave VERCEL, AWS_LAMBDA_FUNCTION_NAME and LAMBDA_TASK_ROOT unset on Railway. They select the serverless import path. No secrets are required by the local worker.

### Check volume ownership

The image runs as node (UID 1000). A mounted disk replaces the directory prepared during the image build. In a Railway SSH session run `id`, `ls -ld /data` and `test -w /data && echo writable`. Confirm the volume is attached in Railway. A writable container directory alone does not guarantee persistence.

If a **new empty** volume is root-owned and the app cannot write, use Railway's documented RAILWAY_RUN_UID=0 override temporarily with public access disabled. Redeploy, connect by Railway SSH, confirm the mount, then run `chown node:node /data`. Remove the override, redeploy and repeat the write check as node. For an existing volume, back it up and check ownership of the database and artwork individually before changing permissions. Never make the directory world-writable.

## Verify before switching traffic

1. Enable [private workspaces](#enable-private-workspaces) before allowing public access. The default local mode shares one library. Keep any local-mode service within a trusted private network.
2. Under Settings → Networking, configure the domain and route to the service's listening port. If using a proxy, preserve the original Host header. Set the Railway health check path to `/healthz`. It returns 200 when access settings and workspace directories are ready, even when the homepage asks for sign-in. It returns 503 when setup is unavailable.
3. Upload an image, extract a sticker, edit a text label, preview a border, and export a PNG and SVG. This exercises the Python worker. Loading the home page alone does not.
4. Save a named project. Redeploy the same service with the volume attached. Reopen the project and confirm the original artwork and export still work. Configure volume backups before storing important projects.
5. Switch your domain only after these checks. Keep the previous deployment available during migration. Temporary Vercel files do not transfer automatically. To move an existing local library, stop writes and copy the complete data directory, including SQLite files and artwork, together.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| EROFS under /var/task | Confirm the browser points to Railway and the selected deployment used the Dockerfile. |
| EACCES or SQLite read-only errors | Check the mount, UID, file ownership and free disk space. |
| Upload works but Design fails | Check the worker path. Run `/opt/studio/bin/python -c "import PIL, numpy, cv2"` in the container and inspect runtime logs. |
| Unknown action or old error wording | Check the deployed commit and domain. Inspect the failing request path and HTTP response before changing limits. |
| 502 | Remove custom start commands and confirm the domain targets the port printed in the Next.js logs. |
| Empty library after redeploy | Check the environment, service, volume and mount path before saving more data. Reattach the original volume or restore a backup. |

For rollback, redeploy the last working Docker revision against the same compatible volume. Restore a backup if a schema change requires it.

Railway references cover [Dockerfiles](https://docs.railway.com/builds/dockerfiles), [volume permissions and limits](https://docs.railway.com/volumes/reference), [backups](https://docs.railway.com/volumes/backups) and [public networking](https://docs.railway.com/networking/public-networking).

The PDF finishing build installs ReportLab through the worker requirements file. Redeploy with a fresh Docker build when upgrading. Verify a sheet PDF with optional marks, bleed, and a CutContour spot separation using disposable artwork before sending it to production.

## Enable private workspaces

Before opening the service to users, provision accounts using the [private workspace guide](PRIVATE_WORKSPACES.md). Set `STUDIO_REQUIRE_AUTH=1` and the generated `STUDIO_ACCOUNTS` JSON in the Railway service variables. Verify the HTTPS sign-in prompt and separate libraries on a staging service first. Each account uses a directory within the existing persistent volume. Shared library data requires an explicit migration.

### Verify staging before promotion

Run these checks against the staging HTTPS address after the staging service starts:

```sh
curl --fail --silent --show-error "$STUDIO_STAGING_URL/healthz"
curl --silent --show-error --output /dev/null --write-out '%{http_code}\n' "$STUDIO_STAGING_URL/"
```

The readiness response should be `{"status":"ready"}`. The anonymous homepage request should return 401 in private mode. Use two disposable accounts to verify sign-in, separate project lists, asset isolation and PDF export. Redeploy the same service and verify the test project and artwork reopen from the volume. Check the [release checklist](RELEASE_CHECKLIST.md) before switching traffic.
