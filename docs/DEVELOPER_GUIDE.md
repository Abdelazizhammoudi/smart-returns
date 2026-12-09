# Smart Returns developer handover

**Checkpoint:** SaaS beta 1.6, feature freeze on 8 December 2026. The last feature commit is `6e423d7dce7aca2871780646316fe470630491b1`. This maintenance pass documents existing code without changing user-facing behavior or the database schema.

## 1. Architecture

```text
smart-returns/
  backend/
    config/           Django settings, URLs, production entry point
    fitting/
      models.py       Persistent data definitions
      migrations/     Database schema history (do not rewrite applied migrations)
      urls.py         API route registry
      saas.py         Identity, owned stores/orders, subscriptions, staff overview
      auth_limits.py  Authentication attempt counters
      entitlements.py General fitting preview capabilities
      store_access.py Merchant widget subscription eligibility
      merchant_catalog.py  Owned product and chart management
      merchant_analytics.py Recorded order aggregates
      order_import.py CSV validation and atomic import
      widget_settings.py Persisted branding and effective capabilities
      widget_views.py Product-specific public API
      widget_service.py Body estimation and recommendation orchestration
      engine.py       Pure mathematical fit model
      support.py      Ticket/message workflows and guided help
      views.py        Shared JSON helpers and sample catalog API
      billing.py      Plan price source + legacy sandbox session billing
      prototype.py    Sample fitting and historical session functionality
      test_*.py       Django and engine regression tests
  frontend/
    src/
      main.jsx        Account state, route selection, role-specific shell
      services/api.js Same-origin JSON and CSRF transport
      components/
        saas/         Current account, retailer and administration pages
        avatar/       Anatomical model, morphing and native WebGL rendering
        prototype/    Current sample fitting preview plus historical demo tools
        billing/      Historical session-based revenue demonstration
      config/fit.js   Measurement labels, guidance and fit colors
    public/avatars/   Pinned CC0 model data and attribution
    tests/            Model integrity and deformation tests
  Dockerfile          Build, tests, production startup
  render.yaml         Free hosting Blueprint
```

### Current versus legacy

The entry point imports the SaaS components through `saas/Platform.jsx` and uses `prototype/ShopperDemo.jsx` for the public sample catalog. The published merchant page is `saas/StoreWidget.jsx`. Both fitting views use `prototype/Widget3D.jsx` as a compatibility export of the current anatomical renderer.

The original root-level Avatar, Header, Hero, MeasurementsPanel, RecommendationPanel, FitVisualization, Pricing, RetailerView and RoleWorkspace components, along with most of `components/billing/`, are historical. Keep them separate from new work; do not extend their session-based billing for real accounts. They are retained for history rather than deleted during this freeze.

## 2. Functional flows

**Accounts:** React IdentityPages → saas/register or login → Django User + AccountProfile → authenticated session → role-specific page. Admin roles come from authorized Django superusers only.

**Subscription:** RetailerDashboard → saas/subscription → transaction lock on owner → RetailSubscription + PaymentRecord → effective plan checks. Payments are simulated, and idempotency references protect repeated requests. The server owns price calculation. No actual payment provider.

**Catalog and fitting:** retailer creates Store → Product → ProductSize → publishes if eligible → opens /widget/{store}/{product}/ → widget detail → advice → body estimate → validated size chart → ease ranking → recommendation. Pro/Max also receive body and detailed zone results; Standard must never show an avatar. Public merchant fitting uses the merchant's active subscription, even for an anonymous shopper.

**Avatar:** bodyMorph validates the pinned mesh, computes sparse target weights, deforms vertices and normalizes height; renderer owns WebGL buffers and drawing; HumanAvatar interpolates the shape and updates the graphics on demand. Fit colors come from the backend's zone calculations and update after a recommendation request. No fabric simulation or calibrated body reconstruction.

**Orders:** manual entry or CSV → owned RetailOrder → return status → recorded statistics. References are pseudonymous; this is not automatic commerce synchronization.

**Support:** retailer ticket → SupportTicket + SupportMessage → admin inbox → saved reply. Pro/Max guided assistant returns predefined help. Max priority is a queue flag, not a guaranteed response time. Email delivery and live agent chat are not implemented.

## Presentation walkthrough

- Start at `frontend/src/main.jsx`: React chooses the fitting room or account dashboard by route and role.
- `ShopperDemo.jsx` starts at 180 cm and 75 kg, matching slide 39. On submit, `prototype.py` ranks five nearest fictional examples using normalized squared distance and majority vote; the sample T-shirt returns M. This is not a measured accuracy claim.
- Explain `engine.py`: garment dimension minus estimated body dimension gives ease. Category-specific intervals and weighted penalties rank sizes. The public merchant widget always uses its actual garment chart, so M is not forced for arbitrary products.
- `bodyMorph.js` estimates dimensions and morphs an artist-created mesh; `renderer.js` draws the model with WebGL. Red means tight/short, green means good modeled fit, ochre means loose/long. The 175 cm mesh/inseam reference remains unchanged by the input defaults.
- `entitlements.py` and `store_access.py` enforce package features; Standard cannot access the avatar. `saas.py` controls account-owned stores and simulated subscriptions. No actual payments are made.
- `order_import.py` validates CSV rows, then inserts new references atomically; `merchant_analytics.py` and `order_values.py` aggregate recorded order counts and values. `OrderValueSummary.jsx` renders the results. Returned order value is not money saved or profit.
- `support.py` stores account-specific support conversations. The guided help is rule-based, not a live agent.

## 3. Data relationships

- User 1—1 AccountProfile; User 1—N Store.
- Store 1—N Product 1—N ProductSize 1—N sample Feedback.
- User 1—1 RetailSubscription; User 1—N PaymentRecord.
- Store 1—N RetailOrder (unique store/external reference).
- User 1—N SupportTicket 1—N SupportMessage.
- AuthBucket holds expiring HMAC-keyed counters.

## 4. Coding conventions

- Use concise Python docstrings for public views, services and helpers; use JSDoc-style comments for React components and named functions.
- Describe purpose, ownership, units and side effects where relevant. Avoid restating obvious syntax.
- Keep data validation and authorization in Django, business calculations in service modules, and UI interaction in React.
- Preserve API paths and JSON shapes unless intentionally versioned; update tests and documentation for changes.
- Use integer cents for account billing, centimetres for garment/body dimensions and kilograms for weight.
- Keep secrets out of the repository. Never enable live payment processing as a side effect of a demo change.
- Prefer small focused components and readable multiline JSX when touching a screen. A full automatic formatting pass and further module decomposition can be handled in a dedicated maintenance change; do not mix it with feature changes.

## 5. Release checklist

1. Work on development branch; preserve existing deployed data.
2. Run Django checks, migration check and tests; run Node avatar tests and Vite build.
3. Review tenant ownership and plan checks, especially Standard avatar denial and cross-retailer access.
4. Verify Render uses deploy/render-free, Docker runtime and existing database. Review build, migration and health logs.
5. Manually exercise the registration, login, plan upgrade/downgrade, catalog publication, fitting widget, orders, reports and support on desktop/mobile.
6. Record the commit and the actual tested scope. Live does not mean production certified.

## 6. Next session backlog (not implemented)

1. Max integration API: scoped revocable tokens, audit logging, rate limits and integration docs.
2. Verified purchase-linked feedback and order-item data; no fabricated evidence.
3. Shopify and WooCommerce synchronization with signed webhooks and merchant consent.
4. Email provider, account verification/recovery, support notifications and staff MFA.
5. Complete package benefits: onboarding and defensible return-savings reporting; full localization.
6. Real Stripe test-mode integration with signed webhooks, subscription renewals, invoices and tax handling before live money.
7. Empirical fit validation, product-specific garment rendering, accessibility and performance testing.
8. Production privacy/security review, data retention/export/deletion, durable hosting and backups. The current free database was reported to expire on 7 January 2027; verify before that date.

Do not add these features until the next development session. The current beta is a presentation-ready development checkpoint, not a certified production service.
