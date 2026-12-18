# Finora

**Finora** is a financial habit builder and wealth growth tracker. It helps users understand their financial activity, build consistent money habits, work towards savings goals, and monitor their wealth over time.

[Live application](https://finora-five-pi.vercel.app/) · [Backend API](https://finora-api-jro7.onrender.com/) · [GitHub repository](https://github.com/sairajbuilds/finora)

---

## Features

- **Authentication and roles:** separate user and administrator experiences.
- **Dashboard:** a consolidated view of financial activity and progress.
- **Income and expense tracking:** record and review transactions.
- **Financial habits:** create habits, record completions, review history, and archive or restore habits.
- **Savings goals:** create goals and track contributions towards each target.
- **Wealth tracking:** manage assets and liabilities and review net-worth snapshots.
- **Administration:** view administrative metrics and manage supported platform data.

> The available features and actions depend on the account role and the current application implementation.

## Technology stack

| Area | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling and UI | Tailwind CSS, Lucide React |
| Routing | React Router |
| Server-state management | TanStack Query |
| HTTP client | Axios |
| Charts | Recharts |
| Backend | Node.js, Express 5, TypeScript |
| Database | MongoDB with Mongoose |
| Validation | Zod |
| Authentication | JSON Web Tokens (JWT), bcryptjs |

## Repository structure

```text
finora/
├── client/       # React + TypeScript frontend
├── server/       # Express + TypeScript backend
└── .gitignore
```

## Run locally

### Prerequisites

- Node.js (use Node.js 24 or a compatible recent release)
- npm
- MongoDB database, local or hosted

### 1. Clone the repository

```bash
git clone https://github.com/sairajbuilds/finora.git
cd finora
```

### 2. Configure the backend

```bash
cd server
npm install
```

Create a `.env` file in the `server/` directory:

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d

CLIENT_URL=http://localhost:5173
```

Use a strong, private JWT secret and your own MongoDB connection string. Never commit `.env` files or share production secrets.

### 3. Start the backend

From the `server/` directory:

```bash
npm run dev
```

The backend uses port `5000` by default, unless `PORT` is changed.

### 4. Configure and start the frontend

Open a second terminal:

```bash
cd client
npm install
```

Start the Vite development server:

```bash
npm run dev
```

Vite normally serves the frontend at `http://localhost:5173`.

The frontend must be configured to use the backend URL expected by the API client in the source code. Check the API client/configuration file in `client/src` before adding a client-side environment variable. Do not assume a variable name that is not defined by the application.

## Available scripts

### Frontend (`client/`)

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Run the TypeScript build and create the production frontend |
| `npm run lint` | Run Oxlint |
| `npm run preview` | Preview the production build locally |

### Backend (`server/`)

| Command | Purpose |
|---|---|
| `npm run dev` | Run the backend in watch mode |
| `npm run build` | Compile the TypeScript backend |
| `npm start` | Start the compiled backend |
| `npm test` | Run the habit-metrics regression tests |
| `npm run seed:admin` | Run the administrator seeding script |
| `npm run seed:demo` | Run the guarded demo-data seeding script |
| `npm run migrate:money` | Run the money-unit migration script |

**Seeding and migration caution:** Read the relevant script before running it and verify the target database. The demo seeder has explicit database safeguards and should only be used with an approved development database. Do not run seed or migration scripts against production unless you have reviewed the script and have a verified backup and an intentional migration plan.

## Testing and production build

Run backend tests:

```bash
cd server
npm test
```

Build the backend:

```bash
npm run build
```

Build the frontend in a separate terminal:

```bash
cd client
npm run build
```

The backend test command currently runs the habit-metrics regression tests. A passing test suite does not replace end-to-end testing of authentication, role permissions, financial transactions, savings contributions, and deployment configuration.

## Demo access

The application has a demo user account configured for demonstration:

- **User email:** `demo@finora.app`
- **Password:** Obtain the current demo password from the project owner or the authorized demonstration environment.

Administrator access is separate. Administrator credentials are intentionally not published in this repository. Obtain them through the project owner or the authorized evaluator instructions.

Do not put real passwords, JWT secrets, or database credentials in this README, source control, screenshots, or a public video.

## Deployment

- **Frontend:** [Finora on Vercel](https://finora-five-pi.vercel.app/)
- **Backend:** [Finora API on Render](https://finora-api-jro7.onrender.com/)

Deployment availability depends on the hosting services and their current configuration. Configure the production environment variables in the hosting dashboards rather than committing them to the repository.

## API documentation

The backend exposes REST API routes for authentication, dashboard data, transactions, habits, savings goals, wealth tracking, and administrator operations. For exact route paths, request methods, validation rules, and payloads, refer to the route and controller implementation in `server/src`. This README intentionally avoids listing unverified endpoint paths or request bodies.

## Security notes

- Keep environment files and secrets out of version control.
- Use a unique, strong `JWT_SECRET` outside local development.
- Restrict database access and use a least-privilege database account.
- Keep administrator credentials private.
- Use the guarded demo seeder only with an approved development database.
- Do not use real personal financial data in demonstration accounts.

## Project purpose

Finora was developed as a full-stack project to demonstrate frontend development, backend API design, database modelling, authentication, financial data workflows, and deployment.

---

## License

No license has been specified for this repository. All rights are reserved by default unless a license is added.
