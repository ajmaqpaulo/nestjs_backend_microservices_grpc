# nestjs_backend_microservices_grpc

A **microservices showcase**: four NestJS apps talking to each other over
**gRPC + Protobuf**, with a gateway that exposes a **REST + WebSocket** edge to
the outside world. Demonstrates inter-service streaming RPCs, JWT validation
across service boundaries, and clean separation between contract (`.proto`)
and implementation.

> Companion frontend: **`nextjs_frontend_microservices_grpc`**

---

## What this codebase demonstrates

| Topic | Detail |
|---|---|
| Contract-first gRPC | Proto definitions in `proto/` are the source of truth — every service implements them, the gateway consumes them |
| gRPC streaming | `inventory-svc` streams stock updates back to the gateway, which fans them out to browser clients over WebSocket |
| Cross-service auth | Gateway calls `auth-svc.ValidateToken` over gRPC for every authenticated request; revoked JTIs are cached in Redis |
| Edge translation | Gateway is the only HTTP/WebSocket-aware process. Internal traffic stays in gRPC |
| Errors | gRPC `StatusCode` is translated to stable HTTP codes + a `code` field (e.g. `INVALID_CREDENTIALS`, `TOKEN_EXPIRED`) |
| Workspaces | npm workspaces tie 4 apps + shared libs into one repo without duplicating dependencies |
| Observability | NestJS logger per service · request id propagation · liveness/readiness probes |

---

## Architecture

```
                ┌─────────────────┐
   browser ───► │  gateway :4090  │  REST  +  WebSocket
                │  (NestJS HTTP)  │
                └────┬──┬──┬──────┘
                gRPC│  │  │gRPC
                    │  │  │
       ┌────────────┘  │  └────────────┐
       ▼               ▼               ▼
 ┌───────────┐  ┌───────────────┐ ┌───────────┐
 │ auth-svc  │  │ inventory-svc │ │ orders-svc│
 │ :5081 HTTP│  │   :5082 HTTP  │ │ :5083 HTTP│
 │ :5091 gRPC│  │   :5092 gRPC  │ │ :5093 gRPC│
 └────┬──────┘  └────┬──────────┘ └────┬──────┘
      │              │                  │
      └──────────────┴──────────────────┘
                     │
                     ▼
              ┌──────────────┐
              │ Redis :6381  │
              └──────────────┘
```

HTTP ports on each service expose `/health/{live,ready}` and `/metrics` only —
they are NOT how clients talk to the service. All real traffic uses gRPC.

---

## Stack

- **Node.js** 20+
- **NestJS** 10 (monorepo with npm workspaces)
- **gRPC** via `@grpc/grpc-js` + `@grpc/proto-loader`
- **Protobuf** (`.proto` schemas in `proto/`)
- **Redis** for the JWT denylist
- **Socket.IO** at the gateway edge
- **jsonwebtoken** for HS256 access tokens

---

## Project layout

```
backend/
├── apps/
│   ├── auth-svc/        Login, ValidateToken, Logout (gRPC + JWT issue/verify)
│   ├── inventory-svc/   Products list/get, AdjustStock, StreamStockUpdates
│   ├── orders-svc/      Place / get / list orders
│   └── gateway/         REST + WebSocket edge; calls the 3 svcs over gRPC
├── libs/                Shared error types, logger, gRPC helpers
├── proto/               .proto definitions (the contracts)
├── package.json         workspaces + start scripts
├── nest-cli.json
└── tsconfig.json
```

---

## Requirements

- **Node.js 20+**
- **Redis** reachable at `REDIS_URL` (default `redis://localhost:6381`)

---

## Quick start

```bash
# 1) Redis
docker run -d --name microsvc-redis -p 6381:6379 redis:7-alpine

# 2) Install workspaces
npm install

# 3) Start all four services together (auth, inventory, orders, gateway)
npm run start:all
```

Or start individual services:

```bash
npm run start:auth        # HTTP :5081, gRPC :5091
npm run start:inventory   # HTTP :5082, gRPC :5092
npm run start:orders      # HTTP :5083, gRPC :5093
npm run start:gateway     # HTTP :4090
```

---

## Configuration

| Var | Default | Service |
|---|---|---|
| `REDIS_URL` | `redis://localhost:6381` | auth, inventory, orders |
| `JWT_SECRET` | dev placeholder (HS256, 32+ chars) | auth-svc |
| `AUTH_HTTP_PORT` / `AUTH_GRPC_URL` | `5081` / `0.0.0.0:5091` | auth-svc |
| `INVENTORY_HTTP_PORT` / `INVENTORY_GRPC_URL` | `5082` / `0.0.0.0:5092` | inventory-svc |
| `ORDERS_HTTP_PORT` / `ORDERS_GRPC_URL` | `5083` / `0.0.0.0:5093` | orders-svc |
| `GATEWAY_PORT` | `4090` | gateway |

---

## Gateway endpoints (REST)

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/auth/login` | Login (returns `accessToken`, `expiresInSeconds`) |
| `POST` | `/api/auth/logout` | Logout (Bearer required, JTI added to denylist) |
| `GET`  | `/api/products` | List products (Bearer required) |
| `GET`  | `/api/products/:id` | Single product |
| `POST` | `/api/products/:id/adjust-stock` | Adjust stock (warehouse + admin) |
| `POST` | `/api/orders` | Place an order |
| `GET`  | `/api/orders/:id` | Single order |
| `GET`  | `/api/orders` | List orders |
| `GET`  | `/health/live` | Liveness |
| `GET`  | `/health/ready` | Readiness |

WebSocket: `ws://localhost:4090` — subscribe by sending
`{ "event": "subscribe", "data": { "productId": "..." } }`. The gateway
opens a gRPC stream against `inventory-svc.StreamStockUpdates` and forwards
each frame to subscribed clients.

### Demo credentials

| Email | Password | Roles |
|---|---|---|
| `admin@portfolio.test` | `Admin!Passw0rd` | admin + warehouse |
| `warehouse@portfolio.test` | `Warehouse!1` | warehouse |
| `viewer@portfolio.test` | `Viewer!1` | viewer (read-only) |

These are demo seed data in `auth-svc/src/users.service.ts` — replace with a
real user store before any real use.

### Stable error codes

| HTTP | code | When |
|---|---|---|
| 400 | `VALIDATION` | DTO failed `class-validator` |
| 401 | `INVALID_CREDENTIALS` | Login failed |
| 401 | `TOKEN_EXPIRED` | JWT past `exp` |
| 401 | `TOKEN_REVOKED` | JTI in Redis denylist |
| 403 | `INSUFFICIENT_ROLE` | Logged in but missing required role |
| 404 | `NOT_FOUND` | Product / order not found |
| 409 | `CONFLICT` | Concurrency conflict on stock adjust |
| 500 | `INTERNAL` | Anything else |

---

## License

MIT — see `LICENSE`.

## Author

Paulo Andrade
