# ShopQA | E-commerce regression engineering

**Kevyn F. Silva Núñez · QA portfolio · Project 05**

A Spanish-language electronics storefront with an English test suite, built to investigate pricing errors, inventory drift and duplicate payment retries using synthetic data. All payments are simulations. No third-party merchants are contacted.

[Windows quick start](INICIO.md) · [Test plan](docs/test-plan.md) · [Architecture](docs/architecture.md) · [Case inventory](docs/cases.csv) · [Test evidence](evidence/node.tap)

## Quick start

Use Node.js 24 LTS. Run npm start and open http://127.0.0.1:4175. The default SQLite store is created automatically. Use the demo sign-in buttons or demo@shop.test / Demo123! and admin@shop.test / Admin123!. Password recovery creates a short-lived, single-use key in the server log for the laboratory. Use invented data only.

| Command | Purpose |
|---|---|
| npm test | Isolated API regression on SQLite, no package install required |
| npm ci | Install pinned dependencies including test tooling |
| npx cypress install | Download the matching desktop binary if necessary |
| npm run lint | Check JavaScript |
| npm run smoke | Run the browser smoke spec against the running app |
| npm run regression | Run all Cypress specs and generate an HTML report |
| npm run cy:open | Interactive diagnosis |
| docker compose up --build --wait | Alternative local runtime with PostgreSQL |

The store and Docker use the same port. Start only one. The standalone Node test suite deliberately ignores DATABASE_URL. GitHub Actions runs Cypress against Docker for Electron, Chrome and Firefox. Review artifacts in Actions and require the three checks in branch settings.

## Rules

Amounts are integer DOP cents. SAVE10 applies a 10% discount and SAVE20 applies a 20% discount. OLD10 is expired. Tax is a simulated 18% on the discounted subtotal. Delivery costs RD$ 200 below RD$ 5,000 after discount and is free at or above the threshold. Reversals restock once. Admin users can edit inventory, mark orders as shipped, inspect invoices and manage user roles/status. Customer accounts see only their own orders and can request returns by invoice number. Returns are immediate, with no physical logistics or real refunds.

## Evidence and limitations

The TAP file and reports/api.html record an actual Node run. Cypress HTML is generated in reports/browser after execution. No browser pass count is assumed. Keep test databases isolated. Session cookies are local HTTP only. Recovery, public demo accounts and simplified order states are teaching features. Do not use this application in production.
