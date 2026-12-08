# Civic Lens

The React client and Express backend use TypeScript with strict checking. Existing application behavior and dependency version ranges are preserved. Node.js 24 is recommended (the conversion was checked on Node.js 24.20.0).

## Install and run

Install dependencies separately in each package with `npm ci`.

| Directory | Command | Purpose |
| --- | --- | --- |
| `client` | `npm run dev` | Start Vite development server |
| `client` | `npm run compile` | Check TypeScript without emitting files |
| `client` | `npm run build` | Check TypeScript and build production assets in `dist` |
| `client` | `npm run lint` | Run ESLint with TypeScript and React rules |
| `client` | `npm run preview` | Preview the production client build |
| `backend` | `npm run dev` | Run TypeScript through tsx with nodemon |
| `backend` | `npm run compile` | Compile backend, configuration, scripts, and migrations to `dist` |
| `backend` | `npm run build` | Run backend compilation |
| `backend` | `npm start` | Run `dist/server.js` after building |
| `backend` | `npm run generate-migration -- migration-name` | Generate a typed migration in `migrations` |
| `backend` | `npm run migrate` | Build and run compiled migrations against the configured database |

The backend continues to read `backend/.env`, then the repository `.env`, in both development and compiled execution. It uses the existing `HOST`, `PORT`, `DB_URL`, `JWT_KEY`, and `SALT` settings; the Sequelize CLI configuration also uses `DB_USER` and `DB_PASSWORD`.

Migration source files use `.ts`; compiled migration filenames retain `.js` and their original timestamps/names so existing Sequelize migration history remains valid. Sequelize CLI runs the compiled files, consistent with its [JavaScript migration interface](https://sequelize.org/docs/v6/other-topics/migrations/).

## Existing dependency compatibility review

All existing dependencies are retained with their original version ranges. No TypeScript incompatibility required replacing a package.

| Existing dependency | TypeScript integration |
| --- | --- |
| `bcrypt` | Added `@types/bcrypt`; native hashing checked at runtime |
| `cors` | Added `@types/cors` |
| `dotenv` | Bundled declarations |
| `express` | Added Express 5 `@types/express`; typed routes and middleware |
| `jsonwebtoken` | Added `@types/jsonwebtoken`; token signing and verification checked |
| `pg` | Added `@types/pg`; remains Sequelize's PostgreSQL driver |
| `pg-hstore` | Loaded internally by Sequelize; no direct application import requires declarations |
| `sequelize` | Bundled declarations; typed models using the existing `define` API |
| `nodemon` | Continues as the development watcher, launching tsx |
| `sequelize-cli` | Retained; runs compiled migrations and configuration; generator wraps its existing template |
| `bootstrap` | Added `@types/bootstrap` for the Offcanvas JavaScript import; CSS imports supported by Vite |
| `react` | Existing `@types/react` retained |
| `react-dom` | Existing `@types/react-dom` retained |
| `react-router-dom` | Bundled declarations |
| `@eslint/js` | Retained recommended rules alongside TypeScript rules |
| `@types/react` | Existing declarations compile with the converted components |
| `@types/react-dom` | Existing declarations compile with the React entry point |
| `@vitejs/plugin-react` | Retained; processes TSX in the verified production build |
| `eslint` | Retained; TypeScript parsing/rules added through `typescript-eslint` |
| `eslint-plugin-react-hooks` | Existing rules pass on the converted components |
| `eslint-plugin-react-refresh` | Existing rules pass on the converted components |
| `globals` | Existing browser-global configuration retained |
| `vite` | Retained; processes TypeScript, TSX, CSS, and TypeScript configuration |

Added development tooling: TypeScript 5.9, Node.js 24 declarations, tsx (backend), and typescript-eslint (client), plus the declaration packages noted above. The backend Jest suites exercise authentication, issues, and voting with mocked database models. Build the backend before running `npm test -- --ci`. CI also starts the production containers and checks HTTP routing against a real PostgreSQL-backed server.


## AWS deployment with Docker

Traffic flows from host Nginx (HTTPS with Certbot) to the frontend container on
`127.0.0.1:8080`. Caddy serves React, including its page-refresh fallback, and
preserves `/api` when forwarding to `backend:4000`. Only Nginx is public; neither
PostgreSQL nor the backend publishes a host port. Development requests also use
`http://127.0.0.1:4000/api`.

### First deployment on EC2

Install Git, curl, Nginx, Docker Engine, and the Compose plugin on Ubuntu 24.04.
Enable Docker and Nginx at boot. Give the deployment user Docker access, and clone
this repository into `/var/www/civic-lens`, owned by that user. Host Node, PM2,
and PostgreSQL installations are not needed.

After the deployment changes have been merged, run on EC2:

```bash
cd /var/www/civic-lens
git pull --ff-only origin main
cp .env.example .env
chmod 600 .env
openssl rand -hex 32
openssl rand -hex 32
nano .env
```

Paste the two generated values into `POSTGRES_PASSWORD` and `JWT_KEY`, respectively.
Do not share them or commit `.env`. Hexadecimal passwords avoid URL-encoding issues
in `DB_URL`. The Compose file supplies the remaining backend settings.

```bash
bash scripts/deploy.sh
```

The script uses a stable Compose project name, builds both application images,
waits for health checks, then checks the API through Caddy. Database files persist
in the project's `postgres_data` volume. Do not run `docker compose down --volumes`
on EC2. Changing the password in `.env` does not change credentials in an already
initialized database; coordinate password changes with PostgreSQL itself.

The server currently uses `db.sync()` at startup to create missing tables. This
is not a versioned schema migration strategy and does not automatically apply all
future schema changes. Review and apply migrations deliberately before releasing
schema changes, with a database backup.

### Nginx and HTTPS

```bash
sudo cp deploy/nginx/civic-lens.conf /etc/nginx/sites-available/civic-lens
sudo ln -s /etc/nginx/sites-available/civic-lens /etc/nginx/sites-enabled/civic-lens
```

Disable the enabled Ubuntu default site before enabling this default server.
Test with `sudo nginx -t`, then run `sudo systemctl reload nginx`. Once your DNS A
record points to EC2, replace `server_name _;` in the installed file with your
hostname, test and reload, and configure Certbot for that hostname. Test renewal
with `sudo certbot renew --dry-run`. Leave ports 80 and 443 accessible publicly;
keep 4000, 5432, and 8080 closed. Restrict SSH to the addresses needed for access.

### CI/CD

`.github/workflows/ci.yml` runs on pull requests and is reused by CD. It compiles
and tests the backend, builds React, builds and starts the production containers
with disposable credentials, and checks the frontend, SPA fallback, API proxy,
and unauthenticated API access. The client has no separate unit-test script.

`.github/workflows/cd.yml` validates every push to `main` before its dependent
SSH deployment job. Add these GitHub Actions repository secrets before enabling
successful automated deployment:

| Secret | Value |
| --- | --- |
| `EC2_HOST` | Server public IPv4 or hostname |
| `EC2_USER` | `ubuntu` |
| `EC2_SSH_KEY` | Dedicated deployment private key (noninteractive, no passphrase) |
| `EC2_KNOWN_HOSTS` | Server host-key entry, verified through a trusted connection |

Append the deployment public key to the server user's `authorized_keys`. The
runner must be allowed to reach EC2 on port 22, and EC2 must be able to fetch the
repository noninteractively. Your phone/hotspot IP rules do not permit GitHub
runners automatically. Choose an appropriate runner/network access arrangement.
Keep strict host-key verification enabled.

Require CI checks and pull requests in the `main` branch rules. CD checks out the
exact validated commit on EC2 in detached mode, so do not edit tracked files on
the server. Future automated deployments fetch and check out new validated commits.
For a manual deployment from detached mode, fetch and explicitly check out the
intended commit rather than using `git pull`.

The deployment rebuilds images on EC2. Budget sufficient RAM/disk for builds;
recreating services can cause brief downtime. Health-check failures fail the job,
but there is no automatic rollback. Docker restart policies restore services after
reboot when the Docker service is enabled. Keep database backups separately.

For status and logs:

```bash
docker compose --project-name civic-lens -f docker-compose.production.yml ps
docker compose --project-name civic-lens -f docker-compose.production.yml logs --tail=100
curl --fail http://127.0.0.1:8080/api/health
```

The health route checks HTTP availability; initial server startup authenticates
and initializes the database before listening. It does not continuously query the
database on each health request. Verify registration, login, issues, and voting
through the public HTTPS address and independently with Postman before submission.

Fly.io settings remain separate. The Caddyfile defaults to the existing Fly API
hostname when `API_UPSTREAM` is unset; Compose overrides it for AWS. Because API
paths now include `/api`, redeploy both Fly apps together if updating them. The
AWS workflow does not deploy to Fly or require `FLY_API_TOKEN`.
