# Smart Returns · MVP 0.1

A measurement-based fitting-room widget prototype for independent apparel retailers. Django JSON REST endpoints + React/Vite. No marketplace or checkout.

## Run locally

Requires Python 3.10+ (Django 5.2 compatible), Node.js 20+ and package registry access. From the extracted `smart-returns` directory, open two terminals.

**Terminal 1 — backend**

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows PowerShell: .venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py createsuperuser
python manage.py runserver 127.0.0.1:8000
```

**Terminal 2 — frontend**

```bash
cd frontend
npm install
npm run dev
```

Open http://127.0.0.1:5173/ (use the same hostname consistently). Django admin: http://127.0.0.1:8000/admin/. Sign in using the superuser created locally. The React Retailer tab displays published catalog data; editing takes place in Django admin. The demo store owner account has no usable password. Do not grant untrusted merchants admin privileges in this pilot. Refresh the React page after editing a product.

## What the MVP does

- Guest shoppers enter category-specific body measurements, choose slim/regular/relaxed fit, and request a recommendation. All units are centimetres. Body measurements are not persisted by the application.
- The backend compares garment dimensions with body measurements, ranks sizes and returns zone-by-zone fit statuses, ease values and target intervals. If no size satisfies all zones, the UI flags that the closest option is not a full match.
- React renders a proportional, schematic SVG avatar with T-shirt or trousers overlays. Compare all available sizes and read the fit labels. The diagram is a symbolic representation, not a reconstruction of actual body shape or fabric physics.
- Django admin creates/edits stores, products and sizes and views feedback. All sample products and size charts are fictional. The engine is calibrated only with illustrative non-stretch assumptions; no trained ML model is included.

## API contract

| Method | Route | Function |
|---|---|---|
| GET | /api/products/ | Published product catalog, measurements, available sizes, CSRF cookie |
| POST | /api/recommend/ | Stateless fit calculation |
| POST | /api/feedback/ | Save anonymous observed fit feedback (session duplicate check) |

For POST, send JSON and the CSRF cookie/header as React does. Example recommendation payload:

```json
{"product_id":1,"body":{"height":175,"chest":94,"waist":88,"shoulder":44},"preference":"regular"}
```

Demo T-shirt: M (chest +8 cm, waist +10 cm, shoulder +0 cm) satisfies all regular-fit ranges. Product ID may vary; use the catalog response.

## Data model

`User 1—N Store 1—N Product 1—N ProductSize 1—N Feedback`. Each size stores validated category-specific garment dimensions. Body profiles and recommendation history are not saved in this MVP. Staff authorization is Django admin's default; multi-tenant store isolation and separate retailer roles are not implemented.

## Testing

```bash
cd backend
python -m unittest fitting.test_engine -v  # requires no Django
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test fitting
```

From `frontend`, run `npm run build` after installation. Eight standalone engine tests passed in the creation environment. Django and npm dependencies were unavailable there, so Django integration tests, migrations at runtime, and the React build/browser test remain to be verified on a connected machine.

## Next development milestones

1. Run migrations, API tests, frontend build and end-to-end browser checks. Test on desktop and phone.
2. Replace fictional chart with real measured garments; test against wearers and adjust rules. Collect fit outcomes only with clear data governance.
3. Improve avatar proportions, sleeves and length zones; add stretch and garment construction only with measured stretch/recovery and empirical calibration. Extend categories.
4. Implement tenant-scoped retailer accounts, structured size chart editor, CSV import, versioning, authentication and permissions, abuse/rate limiting, and dashboard analytics.
5. Implement product-page widget integration, CSP, cross-origin strategy, consent/privacy documentation, retention controls, accessibility and monitoring. Move to PostgreSQL, HTTPS, secure cookies, a secret manager, production WSGI server and Nginx. Build and validate deployment before exposing publicly.

## Source alignment

The scope follows the earlier Smart Returns project plan: product-page sizing advice for small apparel stores with a simple 2D fit visualization. The newer linked Phase 2 report, survey, Canva and financial plan have not been opened; reconcile this prototype with their actual contents before finalizing requirements.
