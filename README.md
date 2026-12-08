# Smart Returns · SaaS beta 1.6

A product-page fitting assistant for independent clothing retailers. Shoppers receive free sizing advice; retailers subscribe to store tools. Smart Returns is not a clothing marketplace and does not collect shopper purchase payments.

**Live beta:** https://smart-returns.onrender.com/  
**Deployment branch:** `deploy/render-free` · **Development branch:** `develop/saas-foundation`

## Current functionality

- Separate shopper, retailer and administrator accounts with email/password authentication.
- Retailer-owned stores, products, size charts and published product-specific fitting links.
- Sandbox subscriptions and persistent payment history; no actual money is charged.
- Standard: size recommendations, basic recorded order statistics, portal support. **No avatar.**
- Pro: live anatomical 3D fitting preview, optional measurements, advanced analytics, branding, two widget languages and guided support.
- Max: Pro benefits plus multiple stores, seven supported core widget languages, monthly order-outcome CSV and priority support tickets. Real integration API, onboarding workflow and causal savings reports remain unfinished.
- Recorded orders and returns, CSV import, role-restricted admin workspace and persistent support threads.
- Public sample fitting preview uses clearly labelled fictional reviews. Published merchant widgets use their own garment charts, not fictional customer reviews.

## Local development

Requirements: Python 3.12 and Node.js 22 recommended (matching Docker). The local backend defaults to SQLite; hosted settings require PostgreSQL.

Backend:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
# Windows PowerShell: .venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py createsuperuser
python manage.py runserver 127.0.0.1:8000
```

Frontend (second terminal):

```bash
cd frontend
npm ci
npm run dev
```

Open http://127.0.0.1:5173/. Keep the same hostname across browser requests for session and CSRF handling. Local registration and sandbox checkout are enabled by default. Use synthetic data and a unique password. Administrator accounts must be created with authorized server access, never public signup.

## Tests

```bash
# From backend/
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test fitting

# From frontend/
node --test tests/avatar.test.js
npm run build
```

The Docker build runs the avatar tests, Vite production build and Django tests. The last feature release passed 32 Django tests and 4 avatar tests and was confirmed live on Render on 8 December 2026. A successful build does not replace browser, accessibility or security testing.

## Documentation

- [Developer handover and architecture](docs/DEVELOPER_GUIDE.md) — start here when continuing development.
- [SaaS conception and release history](SAAS_CONCEPTION.md) — requirements, past stages and remaining release gates.
- [Backend API reference](backend/README.md) — endpoints, ownership and plan rules.
- [Deployment guide](DEPLOYMENT.md) — Render configuration and release checks.
- [Avatar asset licence](frontend/public/avatars/ASSET_LICENSE.md) — pinned MakeHuman source and modifications.
- [Historical revenue demo](REVENUE_DEMO.md) — original session-based prototype, not the current SaaS flow.

## Beta boundaries

Do not use the platform for real customer records or live payments yet. Email verification, password recovery, verified purchase feedback, merchant commerce integrations, full localization and security/accessibility review are pending. Anthropometric estimates and garment fit rules are not validated; the avatar is a clothed anatomical mesh, not a physical garment simulation. Free Render database storage expires; arrange persistence before relying on stored data.
