# Mini ERP

A small, production-style ERP for a Uruguayan distributor: **inventory**, **sales orders** and **invoicing with Uruguayan VAT (IVA)**, with role-based access for administrators, sales staff and the warehouse.

Built with **ASP.NET Core 8**, **EF Core**, **Azure SQL**, **Angular 19** and **Angular Material**, tested with **xUnit**, packaged with **Docker** and deployed to **Azure App Service** through **GitHub Actions**.

> The code and docs are in English; the user interface is in Spanish (es-UY), as it would be for a local customer.

![Dashboard](docs/screenshots/dashboard.png)

## Features

| Module | What it does |
| --- | --- |
| **Inventory** | Product catalog with SKU, price before tax and IVA category. Every stock change is a recorded movement (purchase, adjustment, sale, sale cancellation) with user and reason. Low-stock alerts against a per-product minimum. |
| **Orders** | Draft orders with price snapshots per line. Confirming an order validates and reserves stock atomically; cancelling a confirmed order returns it. |
| **Invoicing** | Issues a sequential invoice (`A-000001`) from a confirmed order, with totals split by IVA rate (22% basic, 10% minimum, exempt) and a downloadable PDF. Invoices are immutable. |
| **Users & roles** | ASP.NET Core Identity with JWT bearer tokens. Admins manage users and roles. |
| **Dashboard** | Active products, low stock, orders to prepare and monthly invoiced amount. |

### Roles

| | Admin | Vendedor (sales) | Depósito (warehouse) |
| --- | :-: | :-: | :-: |
| View inventory and orders | ✔ | ✔ | ✔ |
| Create / edit products | ✔ | | |
| Register stock purchases and adjustments | ✔ | | ✔ |
| Manage customers, create and confirm orders | ✔ | ✔ | |
| Issue invoices and download PDFs | ✔ | ✔ | |
| Manage users | ✔ | | |

Roles are enforced on the API (`[Authorize(Roles = ...)]`) and mirrored in the UI (menu, route guards and hidden actions).

## Architecture

```
mini-erp/
├── backend/
│   ├── src/
│   │   ├── MiniErp.Core            Domain entities, business rules, IVA calculator (no dependencies)
│   │   ├── MiniErp.Infrastructure  EF Core DbContext + migrations, Identity, services, QuestPDF invoice
│   │   └── MiniErp.Api             Controllers, DTOs, JWT auth, error handling; serves the Angular SPA
│   └── tests/MiniErp.Tests         xUnit: domain unit tests + API integration tests
├── frontend/                       Angular 19 standalone app, Angular Material, signals
├── infra/                          Bicep template + one-time Azure setup script
├── .github/workflows/              CI (build, test, Docker) and CD to Azure App Service
├── Dockerfile                      Multi-stage: Angular build → .NET publish → runtime image
└── docker-compose.yml              SQL Server 2022 + app
```

Design decisions worth mentioning:

- **Rich domain model.** Stock can only change through `Product.ApplyMovement`, and order state transitions live in `Order` (`Confirm`, `Cancel`, `MarkInvoiced`). Controllers stay thin and the rules are unit-testable without a database.
- **Prices are stored before tax** and IVA is computed per rate over the net totals, rounded to 2 decimals (`TaxCalculator`). Order lines snapshot name, price and rate so later catalog changes never alter past orders or invoices.
- **Invoices persist their totals** so they remain correct even if tax rules change.
- **Optimistic concurrency** on products (`ConcurrencyStamp`) prevents two users from overselling the same stock. Unique indexes protect invoice numbering and double invoicing.
- **Errors as RFC 7807 Problem Details**, with user-facing Spanish messages for business-rule violations.
- **One deployable.** The API serves the compiled Angular app from `wwwroot`, so there is a single App Service, no CORS in production and one pipeline.
- **Two database providers.** SQL Server / Azure SQL in production (with EF migrations); SQLite for zero-setup local development and fast integration tests.

## Running locally

Demo users (password `Demo1234!`): `admin@demo.uy`, `vendedor@demo.uy`, `deposito@demo.uy`. The login page lets you pick one with a click.

### Option A: .NET + Node, no database to install (SQLite)

```bash
# Terminal 1: API on http://localhost:5080 (Swagger at /swagger)
cd backend/src/MiniErp.Api
dotnet run

# Terminal 2: Angular dev server on http://localhost:4200 (proxies /api to :5080)
cd frontend
npm install
npx ng serve
```

### Option B: Docker (SQL Server, same as production)

```bash
docker compose up --build
# http://localhost:8080  and  http://localhost:8080/swagger
```

### Tests

```bash
cd backend
dotnet test
```

The suite has unit tests for the IVA calculator, stock movements and the order lifecycle, plus integration tests that boot the real API (`WebApplicationFactory`) against a throwaway SQLite database to check authentication, role enforcement and the full order → invoice → PDF flow.

## Deploying to Azure

Resources (defined in [`infra/main.bicep`](infra/main.bicep)), chosen to cost nothing or close to it:

| Resource | SKU | Cost |
| --- | --- | --- |
| App Service plan (Linux) | F1 | Free (sleeps when idle, 60 CPU min/day). Switch to B1 (~USD 13/month) for always-on. |
| App Service (.NET 8) | | Included in the plan |
| Azure SQL Database | Serverless GP_S_Gen5, free offer | Free up to 100,000 vCore-seconds and 32 GB per month, auto-pauses when exhausted |

One-time setup (requires the Azure CLI and `az login`):

```bash
./infra/deploy.sh rg-mini-erp brazilsouth CarlosGardel1891/mini-erp
```

On a subscription without Azure SQL (for example *Azure for Students Starter*), deploy with SQLite stored on the App Service's persistent `/home` share instead. It is still $0 and fine for a demo:

```bash
DATABASE_PROVIDER=Sqlite ./infra/deploy.sh rg-mini-erp eastus2 CarlosGardel1891/mini-erp
```

The script deploys the Bicep template, generates the SQL password and JWT key, and creates an Entra ID app with a **federated credential** so GitHub Actions can log in to Azure via **OIDC**, without any stored password. Its role is limited to *Website Contributor* on this one web app. It prints three secrets (`AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`) and one variable (`AZURE_WEBAPP_NAME`) to add under *Settings → Secrets and variables → Actions*.

After that, every push to `main` runs [`deploy.yml`](.github/workflows/deploy.yml): build Angular, run the tests, publish the API with the SPA inside, deploy to App Service and smoke-test `/health`. The database schema is migrated on startup.

## Screenshots

| | |
| --- | --- |
| ![Inventory](docs/screenshots/inventory.png) | ![New order](docs/screenshots/new-order.png) |
| ![Order detail](docs/screenshots/order-detail.png) | ![Invoice PDF](docs/screenshots/invoice-pdf.png) |

## Roadmap

Ideas that are deliberately out of scope for now:

- Electronic invoicing (CFE) with DGI through a certified provider.
- Managed identity for the database connection instead of SQL authentication, and Key Vault for secrets.
- Pagination and server-side sorting for large catalogs.
- Purchase orders and suppliers.
- Multi-currency (USD) with BCU exchange rates.

## License

MIT
