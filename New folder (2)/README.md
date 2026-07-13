# Payment Gateway (Spring Boot + React + Stripe)

A full-stack payment gateway that lets merchants take card payments through
Stripe, save them to a PostgreSQL database, and refund them – with a modern
React dashboard on top.

```
Browser (React + Stripe Elements)
        │
        ▼
Spring Boot REST API  ──►  Stripe API (PaymentIntent, Refund)
        │
        ▼
PostgreSQL (merchants, customers, payments, refunds)
```

## Project layout

```
.
├── backend/          # Spring Boot 3, Java 21, Maven wrapper
│   └── src/main/java/com/paymentgateway
│       ├── config/         # StripeConfig, OpenApiConfig, CORS
│       ├── controller/     # MerchantController, CustomerController,
│       │                     PaymentController, RefundController
│       ├── service/        # Business logic per module
│       ├── repository/     # Spring Data JPA repos
│       ├── entity/         # JPA entities + status enums
│       ├── dto/            # Request/response DTOs
│       ├── exception/      # Domain exceptions + @RestControllerAdvice
│       └── util/           # MoneyUtil (dollars ↔ Stripe minor units)
├── frontend/         # Vite + React 18 + Stripe.js
│   └── src/
│       ├── pages/          # Dashboard, Merchants, Customers, Payments,
│       │                     NewPayment, PaymentDetail, Refunds
│       ├── components/     # Layout, Sidebar, Modal, Toaster, StatusBadge
│       ├── api.js          # axios wrapper hitting /api/*
│       └── stripe.js       # loadStripe(publishableKey)
└── docker-compose.yml # PostgreSQL 16 for local dev
```

## Environment variables (`.env`)

All secrets live in a single root **`.env`** file (never committed). A template
is provided as **`.env.example`**.

```powershell
copy .env.example .env
# then edit .env with your Stripe keys
```

| Variable | Used by | Description |
|----------|---------|-------------|
| `STRIPE_SECRET_KEY` | Backend | Stripe secret key (`sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | Backend | Optional webhook signing secret |
| `POSTGRES_*` | Docker Compose / postgres profile | PostgreSQL container config |
| `SPRING_PROFILES_ACTIVE` | Backend | `dev` (H2, default) or `postgres` |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Frontend | Stripe publishable key (`pk_test_...`) |
| `VITE_API_BASE_URL` | Frontend | API prefix (default `/api`) |

`start.bat` loads `.env` for the backend and auto-syncs `VITE_*` lines into
`frontend/.env`. You can also run `sync-frontend-env.bat` manually after editing
the root file.

Get both Stripe keys from: https://dashboard.stripe.com/test/apikeys

## Quick start (Windows one-click)

If you're on Windows, the fastest way is:

```
start.bat   :: launches PostgreSQL (docker), backend, and frontend in labeled windows
stop.bat    :: shuts everything down and frees ports 8080 / 5173
```

`start.bat` also runs `npm install` for the frontend the first time. If Docker
isn't available it will tell you how to run the backend in H2 dev mode instead.

## Prerequisites

- **Java 21** (this project was tested against JDK 22 too)
- **Node.js 18+**
- **Docker Desktop** (only if you want the bundled PostgreSQL). If you already
  have PostgreSQL, adjust `backend/src/main/resources/application.properties`.
- A **Stripe test account** for the publishable & secret test keys.

## 1. Start PostgreSQL

```bash
docker compose up -d
```

This starts PostgreSQL 16 on `localhost:5432`, database `payment_gateway`,
user/password `postgres` / `postgres` – matching `application.properties`.

> Don't want Docker? The backend defaults to an **H2 in-memory database** (`dev`
> profile) — just run `.\mvnw.cmd spring-boot:run` from the `backend` folder.
> No PostgreSQL setup needed.

## 2. Run the backend

```bash
cd backend
# Windows
.\mvnw.cmd spring-boot:run
# macOS/Linux
./mvnw spring-boot:run
```

The Stripe secret key is already wired for you in `application.properties`, but
in production you should provide it via env var:

```powershell
$env:STRIPE_SECRET_KEY = "sk_test_..."
.\mvnw.cmd spring-boot:run
```

Once it boots you get:

- REST API:   http://localhost:8080/api/**
- Swagger UI: http://localhost:8080/swagger-ui.html
- OpenAPI:    http://localhost:8080/v3/api-docs

## 3. Run the frontend

```bash
cd frontend
cp .env.example .env.local   # then paste your pk_test_ key
npm install
npm run dev
```

Then open http://localhost:5173.

The Vite dev server proxies `/api/*` to Spring Boot on `:8080`, so no CORS
issues even without the `WebConfig` fallback.

## REST API cheat-sheet (also in Swagger)

### Merchants
| Verb | Path | Body |
|------|------|------|
| POST | `/api/merchants` | `{ name, email, phone?, businessName?, stripeAccountId? }` |
| GET  | `/api/merchants` | – |
| GET  | `/api/merchants/{id}` | – |
| PUT  | `/api/merchants/{id}` | same as POST |
| DELETE | `/api/merchants/{id}` | – |

### Customers
| Verb | Path | Body |
|------|------|------|
| POST | `/api/customers` | `{ name, email, phone? }` |
| GET  | `/api/customers` | – |
| GET  | `/api/customers/{id}` | – |
| PUT  | `/api/customers/{id}` | same as POST |
| DELETE | `/api/customers/{id}` | – |

### Payments
| Verb | Path | Body / notes |
|------|------|------|
| POST | `/api/payments` | `{ merchantId, customerId?, amount, currency?, description? }` — returns `clientSecret` |
| GET  | `/api/payments` | List, newest first |
| GET  | `/api/payments/{id}` | – |
| GET  | `/api/payments/status/{SUCCESS\|FAILED\|REFUNDED\|...}` | Filter |
| POST | `/api/payments/{id}/sync` | Ask Stripe for the latest status and update locally |

### Refunds
| Verb | Path | Body |
|------|------|------|
| POST | `/api/refunds` | `{ paymentId, amount?, reason? }` — `amount` blank = full refund |
| GET  | `/api/refunds` | – |
| GET  | `/api/refunds/{id}` | – |
| GET  | `/api/refunds/by-payment/{paymentId}` | – |

## Example: end-to-end payment (Postman)

1. **Create merchant**
   ```http
   POST /api/merchants
   {"name":"Acme","email":"acme@example.com","businessName":"Acme Inc"}
   ```
2. **Create customer**
   ```http
   POST /api/customers
   {"name":"Alice","email":"alice@example.com"}
   ```
3. **Create payment** – captures the returned `clientSecret`
   ```http
   POST /api/payments
   {"merchantId":1,"customerId":1,"amount":25.00,"currency":"usd","description":"T-shirt"}
   ```
4. **Confirm the payment** either
   - in the React app (`/payments/new`) with a Stripe test card, or
   - via any Stripe.js integration using the `clientSecret`.
5. **Reconcile the status** (optional – normally done by webhooks)
   ```http
   POST /api/payments/1/sync
   ```
6. **Refund** (full or partial)
   ```http
   POST /api/refunds
   {"paymentId":1,"amount":10.00,"reason":"requested_by_customer"}
   ```

## Stripe test cards

| Card | Behavior |
|------|----------|
| `4242 4242 4242 4242` | Success |
| `4000 0025 0000 3155` | Requires 3D-Secure |
| `4000 0000 0000 9995` | Declined (insufficient funds) |

Any future expiry, any 3-digit CVC, any ZIP.

## Design decisions worth reading before extending

- **Money as `BigDecimal`, Stripe as `long`.** `MoneyUtil` bridges the two so
  the rest of the code never sees "cents". Zero-decimal currencies (JPY, KRW…)
  are handled automatically.
- **PaymentStatus is an internal enum.** We normalize Stripe's ten intent
  statuses down to six business-oriented ones (see `PaymentStatus.java`) so the
  UI has a clean story.
- **`clientSecret` is only returned by `POST /api/payments`.** Every other
  read strips it out via `PaymentResponse.from(...)` to avoid leaking it.
- **Refund updates the parent Payment** atomically inside a single
  `@Transactional` service method, marking it `PARTIALLY_REFUNDED` or
  `REFUNDED` as appropriate.
- **Optimistic ddl-auto=update** for dev speed. Switch to Flyway/Liquibase
  before going to production.

## Next steps (production hardening)

- Add **Stripe webhooks** (`/api/webhooks/stripe`) using
  `stripe.webhook-secret` to receive definitive status updates instead of
  polling `/sync`.
- Add **Spring Security + JWT** on the merchant/dashboard endpoints.
- Replace `ddl-auto=update` with **Flyway** migrations.
- Add **structured logging** (JSON) and request-id propagation.
- Package the frontend build into the Spring Boot jar (or deploy separately
  behind Nginx / Cloudfront).
