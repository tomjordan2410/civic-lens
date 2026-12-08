# CivicLens

CivicLens is a full-stack application for reporting and tracking local community issues. Users can create an account, report an issue, view other reports, and vote on issues that matter to them.

**[Live application](https://civic-lens-by-tj.chickenkiller.com)** · **[API health](https://civic-lens-by-tj.chickenkiller.com/api/health)** · **[GitHub Actions](https://github.com/tomjordan2410/civic-lens/actions)**

Built as a full-stack bootcamp project, with a Dockerized React frontend and Express backend deployed to AWS EC2. GitHub Actions runs automated checks and deploys passing changes after they are merged into `main`.

## Features

- Register, log in, and log out, with JWT authentication and bcrypt password hashing.
- Create community reports with a title, description, and category.
- Browse reports and view individual issue details.
- Edit or delete your own reports; the API checks ownership.
- Update an issue's status between **Open** and **Resolved**.
- Vote on an issue, with duplicate votes prevented for the same user and issue.
- Use the JSON API independently of the React frontend, for example through Postman.
- Access the deployed application over HTTPS.

## Technology

| Area | Tools |
| --- | --- |
| Frontend | React, TypeScript, Vite, React Router, Bootstrap |
| Backend | Node.js 24, Express, TypeScript |
| Database | PostgreSQL 18, Sequelize |
| Authentication | JSON Web Tokens, bcrypt |
| Testing | Jest, Supertest, container HTTP smoke checks |
| Containers | Docker, Docker Compose, Caddy |
| Hosting | AWS EC2, Ubuntu 24.04, Nginx |
| Domain and HTTPS | FreeDNS, Let's Encrypt, Certbot |
| CI/CD | GitHub Actions, SSH deployment, protected `main` branch |

## Architecture

```mermaid
flowchart LR
    Browser[Browser or API client] -->|HTTPS| Nginx[Nginx on EC2]
    Nginx -->|127.0.0.1:8080| Client[Frontend container: Caddy and React]
    Client -->|/api requests| Backend[Backend container: Express]
    Backend --> Database[(PostgreSQL container)]
    Database --- Volume[Persistent Docker volume]
```

Nginx handles public HTTP/HTTPS traffic and TLS certificates. Caddy serves the built React files, provides the fallback for React routes, and forwards `/api` requests to `backend:4000` on the Compose network.

The frontend container's host port is bound to loopback. The backend and database do not publish host ports. Application data is stored in a named PostgreSQL volume and survives normal container recreation.

## Repository structure

```text
.github/workflows/           CI and CD workflows
backend/
  __tests__/                 Authentication, issue, voting, and health tests
  src/                       Controllers, middleware, models, and routes
  migrations/                Sequelize migration source files
  app.ts                     Express app and /api route mounting
  server.ts                  Database connection and HTTP server startup
  Dockerfile                 Backend production build and runtime
client/
  src/                       React components, API service, and types
  Caddyfile                  Static hosting and API proxy
  Dockerfile                 Development frontend container
  Dockerfile.production      React build and Caddy runtime
deploy/nginx/               Host Nginx configuration template
scripts/
  deploy.sh                  EC2 container deployment
  smoke.mjs                  Frontend and API HTTP checks
docker-compose.yml           Local development services
docker-compose.production.yml Production services and health checks
.env.example                 Production environment template
```

## Run locally

### Prerequisites

- Git.
- Docker Engine or Docker Desktop, with Docker Compose.
- Node.js 24 and npm if running builds or tests directly on your computer.

### Development with Docker

Clone the repository:

```bash
git clone https://github.com/tomjordan2410/civic-lens.git
cd civic-lens
```

For a fresh checkout, copy the environment template:

```bash
cp .env.example .env
```

Generate a secret using `openssl rand -hex 32` and set `JWT_KEY` in `.env`. The development Compose file supplies its own local database settings; `POSTGRES_PASSWORD` from the production template is not used by that file.

Start the services:

```bash
docker compose --project-name civic-lens-dev up --build
```

- Frontend: `http://localhost:5173`
- API: `http://127.0.0.1:4000/api`
- Health: `http://127.0.0.1:4000/api/health`

The development database password in `docker-compose.yml` is for local use. Keep development and production on separate Compose project names so their database volumes remain separate.

Stop development containers with:

```bash
docker compose --project-name civic-lens-dev down
```

### Production containers locally

In a fresh checkout, copy `.env.example` to `.env`. Set **both** `POSTGRES_PASSWORD` and `JWT_KEY`, using a separate `openssl rand -hex 32` value for each. Hexadecimal passwords are safe to embed in the database connection URL.

```bash
docker compose --project-name civic-lens-local -f docker-compose.production.yml up -d --build --wait
```

Open `http://127.0.0.1:8080`. This checks the container setup locally; the EC2 host's Nginx and HTTPS configuration are separate.

Do not commit `.env`, private keys, passwords, or tokens. Do not overwrite an existing configured `.env` when updating an installation.

## Build and test

Install dependencies separately in each package. From the repository root:

```bash
cd backend
npm ci
npm run build
npm test -- --ci --runInBand
cd ../client
npm ci
npm run build
cd ..
```

**Build the backend before running Jest:** the tests import compiled files from `backend/dist`.

The backend test suites cover registration, login, authentication failures, issue operations, ownership checks, voting, and the health endpoint. They mock Sequelize models and database operations. The frontend currently has no separate unit-test suite; its production build checks compilation.

CI additionally starts the production containers with a disposable PostgreSQL database and runs `scripts/smoke.mjs`. These HTTP checks verify the React page, client-side route fallback, API proxy, health response, and authentication requirement. They do not replace a full browser test suite or authenticated database integration tests.

### Useful package scripts

| Directory | Command | Purpose |
| --- | --- | --- |
| `backend` | `npm run dev` | Run the backend with TypeScript and automatic restarts |
| `backend` | `npm run build` | Compile TypeScript to `dist` |
| `backend` | `npm start` | Start the compiled `dist/server.js` |
| `backend` | `npm test` | Run Jest |
| `backend` | `npm run generate-migration -- migration-name` | Generate a typed migration |
| `backend` | `npm run migrate` | Compile and run migrations against the configured database |
| `client` | `npm run dev` | Start Vite |
| `client` | `npm run build` | Type-check and build React |
| `client` | `npm run lint` | Run ESLint |

Running the backend outside Compose also requires a reachable PostgreSQL database and environment settings for `DB_URL`, `JWT_KEY`, `SALT`, `HOST`, and `PORT`. It reads `backend/.env`, followed by the root `.env`; existing process environment variables take precedence. Migration source files are TypeScript and are compiled before Sequelize CLI executes them.

## API

Production base URL:

```text
https://civic-lens-by-tj.chickenkiller.com/api
```

| Method | Endpoint | Purpose | Authentication |
| --- | --- | --- | --- |
| GET | `/health` | HTTP health status | Public |
| POST | `/register` | Register and receive a token | Public |
| POST | `/login` | Log in and receive a token | Public |
| GET | `/issues` | List issues | Bearer token |
| GET | `/issues/:id` | View an issue | Bearer token |
| POST | `/new` | Create an issue | Bearer token |
| PUT | `/issues/:id` | Update an issue | Owner's token |
| DELETE | `/issues/:id` | Delete an issue | Owner's token |
| POST | `/issues/:id/vote` | Vote on an issue | Bearer token |

Registration accepts `fullName`, `email`, and `password`. Login accepts `email` and `password`. Both return a `token` and basic user details; tokens expire after 24 hours.

Send JSON request bodies with `Content-Type: application/json`. For protected routes, add this header in Postman or another HTTP client:

```text
Authorization: Bearer YOUR_TOKEN
```

Example issue body for `POST /new`:

```json
{
  "title": "Pothole near the library",
  "description": "A large pothole needs repairing near the entrance.",
  "category": "Roads & Potholes"
}
```

Health check:

```bash
curl https://civic-lens-by-tj.chickenkiller.com/api/health
```

Expected response: `{"status":"ok"}`. The health endpoint checks HTTP availability; it does not query the database on every request.

## AWS deployment

The deployed application runs on an Ubuntu 24.04 EC2 instance, with the repository at `/var/www/civic-lens`. Docker runs the frontend, backend, and PostgreSQL. Nginx runs on the host, and FreeDNS points the public hostname to EC2. Certbot configures the Let's Encrypt certificate and certificate renewal.

### Initial server setup

1. Create EC2, configure SSH access, and allow public ports 80 and 443. Keep 4000, 5432, and 8080 closed publicly.
2. Install Git, curl, Nginx, Docker Engine, and the Compose plugin. Enable Docker and Nginx at boot and grant the deployment user Docker access.
3. Clone the repository into `/var/www/civic-lens`, owned by the deployment user.
4. Copy `.env.example` to `.env`, set the two generated secrets, and restrict permissions with `chmod 600 .env`.
5. Run `bash scripts/deploy.sh` from the repository root.
6. Install `deploy/nginx/civic-lens.conf` as `/etc/nginx/sites-available/civic-lens`, enable its link in `sites-enabled`, and disable the conflicting Ubuntu default site.
7. Set `server_name` to the chosen hostname. Run `sudo nginx -t` before reloading Nginx.
8. Point a DNS A record at EC2. Once it resolves, use Certbot's Nginx integration to enable HTTPS for the hostname.
9. Verify the application, API, and renewal with `sudo certbot renew --dry-run`.

The Compose file supplies `DB_URL`, `HOST=0.0.0.0`, `PORT=4000`, `NODE_ENV=production`, and `SALT=10`. Node, PM2, and PostgreSQL do not need separate host installations.

### Operations

From `/var/www/civic-lens` on EC2:

```bash
docker compose --project-name civic-lens -f docker-compose.production.yml ps
docker compose --project-name civic-lens -f docker-compose.production.yml logs --tail=100
curl --fail http://127.0.0.1:8080/api/health
```

Do not run `down --volumes` on the deployed stack: it deletes the database volume. Changing `POSTGRES_PASSWORD` in `.env` does not change an already initialized database password. Preserve credentials and coordinate database password changes deliberately.

## GitHub Actions CI/CD

### Pull requests: continuous integration

[ci.yml](.github/workflows/ci.yml) runs for pull requests targeting `main`. The required check, **Build, test, and verify containers**, installs dependencies, compiles the backend, runs Jest, builds React, starts production containers, and runs the HTTP smoke checks. Its temporary database is removed after the run.

The `main` ruleset requires pull requests, successful CI, and an up-to-date branch. It also blocks force pushes and branch deletion.

### Merges: continuous deployment

[cd.yml](.github/workflows/cd.yml) runs when code is pushed to `main`, including after a pull request is merged:

1. The `validate` job reuses the CI workflow for the merged commit.
2. The `deploy` job requires successful validation through `needs: validate`.
3. GitHub connects to EC2 using a dedicated deployment SSH key and verified server host key.
4. EC2 fetches the repository and checks out the exact validated commit.
5. [deploy.sh](scripts/deploy.sh) builds the images, recreates services as needed, waits for health checks, and checks the API through Caddy.

Production deployments are serialized to avoid overlapping runs. SSH credentials are removed from the runner afterwards. Nginx and its certificate configuration are managed separately on the host.

Required GitHub Actions repository secrets:

| Secret | Purpose |
| --- | --- |
| `EC2_HOST` | EC2 public IP or hostname |
| `EC2_USER` | Deployment user, currently `ubuntu` |
| `EC2_SSH_KEY` | Dedicated private deployment key |
| `EC2_KNOWN_HOSTS` | Verified SSH host-key entry for EC2 |

The deployment public key is authorized on EC2. The server must accept SSH connections from the runner and be able to fetch GitHub noninteractively. The lecture's setup permits IPv4 SSH access globally with key authentication; a narrower network arrangement is a future hardening task.

### Verification completed

- A successful merge triggered validation and an automatic EC2 deployment.
- HTTPS and certificate-renewal checks succeeded.
- Registration, login, issue operations, and voting were checked manually on the live application.
- A deliberately failing test was pushed on `verify-ci-blocks-failure` and opened as a pull request. CI failed and the required check blocked merging.
- Removing that test restored passing CI. The intentional failure was not merged into `main`.

The failed-test exercise verifies the pull-request gate. The CD workflow's separate dependency ensures its deployment job only runs after validation passes.

Review run history in [GitHub Actions](https://github.com/tomjordan2410/civic-lens/actions) and the verification discussion in [pull requests](https://github.com/tomjordan2410/civic-lens/pulls?q=is%3Apr+head%3Averify-ci-blocks-failure). Keep screenshots of the failed test, blocked merge, restored check, and successful deployment with the project submission.

### Updating the application

Make changes on a branch, push it, and open a pull request into `main`. After required checks pass, merge the pull request. GitHub Actions performs validation and deployment automatically. Update tracked files locally rather than editing them on EC2.

Deployment leaves the EC2 checkout in detached HEAD mode at the validated commit. Automated updates handle this; do not use a plain `git pull` there for later manual updates.

## Current limitations and future improvements

- Database startup uses `db.sync()` to create missing tables. Future schema changes need a reviewed migration strategy and database backups.
- Database volume persistence is not a backup; scheduled backups and restore testing remain future work.
- Container recreation can cause brief downtime, and deployment does not automatically roll back failures.
- Frontend browser automation and authenticated tests against a real database would extend the current test coverage.
- The ordinary EC2 public IPv4 can change after a stop/start. If it changes, update DNS, `EC2_HOST`, and the verified known-hosts entry as needed, or use a stable address.

Existing Fly.io configuration files are retained from an earlier deployment. AWS is the current deployment target, and this GitHub Actions pipeline does not use `FLY_API_TOKEN`.

## CI/CD failure verification

To verify that failing tests block merging, I created a temporary branch with an intentionally failing Jest test and opened a pull request into main.

GitHub Actions detected the failure, and the required status check prevented merging. After removing the test and pushing the change, CI passed again. The verification pull request was closed without merging.

The deployment workflow also requires successful validation before its deployment job can run.

Failed CI check:

![Intentional test failure detected by CI](docs/images/ci-failure.png)

CI passing after removing failing test:

![Restored passing CI check](docs/images/ci-correction.png)

## Author

Tom Jordan — full-stack bootcamp project.
