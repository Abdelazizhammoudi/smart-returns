# Free Render demo deployment

This is a university prototype, not a production service. The Blueprint creates
one free Docker web service and one free PostgreSQL database in Frankfurt.
Django and React share a single HTTPS origin. Vite builds the React assets,
Django serves the API and WhiteNoise serves static files. No credentials are
committed. The application starts with fictional demo garments and no admin
account with a usable password.

## Deploy

1. Sign in at https://dashboard.render.com/ using GitHub.
2. Select New > Blueprint and select Abdelazizhammoudi/smart-returns.
3. Choose the branch containing render.yaml (deploy/render-free, or main after
   review and merge). Review the generated resources and confirm both plans are
   Free before applying. Do not select any paid plan.
4. Inspect the build and service logs. Render assigns the public onrender.com
   URL when deployment succeeds; the exact subdomain depends on availability.
5. Check the home page and /api/products/. Submit a recommendation for each
   category, compare sizes, verify the avatar and test anonymous feedback.
   Verify the mobile layout and that HTTPS and CSRF work.
   
## Limitations

Render's free service sleeps after inactivity. The free PostgreSQL database
expires after 30 days, has no backups, and is not suitable for real customer
data. Export any needed non-sensitive demo data before expiry. The free service
is subject to workspace quotas. Do not expose real retailer accounts or body
measurement records without access controls, validation and privacy review.
The demo catalog is seeded on startup; existing demo size measurements are not
overwritten, but demo product metadata is reset. Local development settings
remain unchanged. Admin provisioning is deliberately not automatic.

See https://render.com/docs/free and https://render.com/docs/blueprint-spec.

## Current hosted beta (v1.6)

The existing service is https://smart-returns.onrender.com/ and is connected to `deploy/render-free` with Docker auto-deploy. Do not create a replacement database or paid resources. The current public beta uses `SAAS_PUBLIC_BETA=1`, `SAAS_REGISTRATION_ENABLED=1`, and `SAAS_SANDBOX=1`. Never commit secret values or live payment credentials. Hosted database access remains restricted. The last confirmed database expiration date is 7 January 2027; check Render for any changes and plan a persistent database before production use.

After a push, inspect Render build logs for the four avatar tests, Django tests and Vite build. Then verify migrations, service health and the intended commit. Smoke-test public registration with synthetic accounts, retailer ownership, a Standard widget with no avatar, Pro/Max 3D preview, order import and support. A Live status confirms infrastructure health, not all browser workflows. For a failed release, inspect logs before modifying configuration, and preserve the existing database. Avoid deploying destructive migrations without a backup.
