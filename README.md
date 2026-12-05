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
| `backend` | `npm start` | Run `dist/app.js` after building |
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

Added development tooling: TypeScript 5.9, Node.js 24 declarations, tsx (backend), and typescript-eslint (client), plus the declaration packages noted above. The existing backend `test` script is still the original placeholder; compilation and smoke checks were used to validate the conversion. Live database operations were not run.
