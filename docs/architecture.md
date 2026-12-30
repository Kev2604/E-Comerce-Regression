# Design and API

The browser renders a single-page storefront from public/app.js. The Node HTTP server serves local assets and a JSON API. The database stores one version of the entire shop in a single row. SQLite uses BEGIN IMMEDIATE. PostgreSQL uses a transaction and SELECT FOR UPDATE. This deliberately serializes even reads, trading throughput for a simple reproducible lab. It is unsuitable for production scale.

Each checkout recalculates prices server-side and validates current stock. Stock updates, order creation and clearing the cart commit together. A key is scoped to the customer. A retry with the same payment and address returns the first order. A changed address or payment conflicts. Use a fresh key for every new purchase. Cancellation and return share a single transition from paid. Failed requests roll back.

GET /health checks the process. All other endpoints use POST /api/{action} with application/json and the sid cookie. Successful responses use HTTP 200. Errors return an error code in JSON.

| Action | Body fields | Contract |
|---|---|---|
| state | none | Public stock and current account snapshot |
| register, login | email, password | Normalized unique email, password length 8–100 |
| recover, reset | email | Recovery key is written only to the local server log, expires in five minutes and is single-use |
| logout | none | Revokes current session |
| cart | id, quantity | Absolute quantity, 0 removes, max 99 |
| favorite | id | Toggle favorite |
| coupon | code | Empty string removes coupon |
| checkout | address, key, payment | 5–150 character address, unique key, approved or declined |
| cancel, return | id | Own order UUID |
| admin | none | All orders, admin only |
| stock | id, quantity | Integer 0–999, admin only |
| ship | id | Mark a paid or processing order as shipped, admin only |
| invoice | invoice | Return invoice details for the customer or all orders for an admin |
| users | none | List users and order counts, admin only |
| user-role | email, admin | Change a user's admin role, except the current account |
| user-status | email, active | Enable or disable a user, except the current account |
| return-invoice | invoice | Return a reversible order identified by its invoice |

Tests use synthetic fixtures. Cypress pages encapsulate login and checkout. Interception simulates a temporary API outage. Never publish live credentials in logs.
