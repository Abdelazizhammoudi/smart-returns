# Smart Returns backend — Django

The backend is the source of truth for identity, tenant ownership, active plan access and durable records. React must not be trusted to enforce security. See [the developer guide](../docs/DEVELOPER_GUIDE.md) for the architecture and [root README](../README.md) for setup.

## Current API

Every path below starts with `/api/`. JSON mutations require a same-origin session and CSRF token as applicable. Authentication, permissions and errors are enforced server-side.

| Method | Path | Purpose |
|---|---|---|
| GET | saas/me/ | Account identity, flags, release marker and CSRF cookie |
| POST | saas/register/, saas/login/, saas/logout/ | Account session management |
| GET | saas/retailer/ | Own stores, plans, order totals and payment history |
| POST | saas/store/ | Create an owned store |
| GET/POST | saas/store/<store_id>/widget/ | Pro/Max store branding and language settings |
| GET | saas/catalog/ | Own products and sizes |
| POST | saas/catalog/action/ | Create product, edit size chart, publish or unpublish |
| POST | saas/order/ | Record purchase or update return status |
| POST | saas/orders/import/ | Import bounded, validated CSV orders |
| GET | saas/analytics/ | Pro/Max recorded return analytics |
| POST | saas/subscription/ | Sandbox purchase/cancellation; idempotent transaction record |
| GET | saas/staff/ | Superuser-only account and transaction overview |
| GET/POST | saas/support/ | Scoped support inbox / create ticket |
| GET/POST | saas/support/<ticket_id>/ | Read, reply or close authorized thread |
| POST | saas/support/assistant/ | Pro/Max predefined help topics |
| GET | widget/<store_id>/<product_id>/ | Published merchant product and effective capabilities |
| POST | widget/<store_id>/<product_id>/advice/ | Stateless chart-based fitting advice |
| GET | products/ | Separate sample catalog |
| GET | prototype/profile/ | Sample preview capabilities |
| POST | prototype/advise/, feedback/ | Sample recommendation and feedback |

Legacy session billing and additional prototype endpoints remain for historical demonstrations/tests. Hosted settings disable legacy billing mutations. They are not the API for new account features.

## Rules and units

- Garment and body dimensions are in centimetres, weight in kilograms.
- Store and catalog access follows authenticated ownership. The public merchant widget checks the merchant's subscription, not the shopper's identity.
- Standard has no avatar, optional measurement or detailed fit-zone response.
- SaaS payment and order amounts are integer euro cents; legacy pricing uses euro amounts. Keep conversions explicit.
- Monthly recorded return rates include pending orders in the denominator. Returned order value is not attributable savings.
- Raw shopper body measurements are not saved by recommendation endpoints. Support and external order references are persistent.
- New data models require migrations; documentation-only edits must not change the schema.

## Tests

```bash
python manage.py test fitting
python manage.py makemigrations --check --dry-run
```

Tests cover engine ranking, API validation, account isolation, CSRF, subscription state, publication, CSV imports, rate limits, analytics, widget settings and support. Add regression tests for any future change in plan permissions.
