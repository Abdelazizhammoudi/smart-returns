# Revenue demonstration (MVP 0.2)

Open /pricing/ or Plans & billing. Source: Stage 2 report §2.2, presentation slides 27–28 and 32. Max capped at 5,000 as specified on slide 28 (report only says over 1,500). The 2027 cohort is the launch scenario; 2028+ represents new customers. All plans are shown for presentation even though slide 22 describes later volume tiers.

Demo sequence: enter 400 orders → Pro → toggle annual (€290) → start 14-day free trial (€0 due) → simulate declined payment → simulate successful payment → show history → change plan → cancel → reset → demonstrate free pilot. No money or payment credentials; session-scoped, no real registration, no automated renewals, no actual pilot seat allocation, and no feature enforcement. Package changes in an active demo begin a new simulated cycle without proration. Future capabilities (3D, review-based advice, multilingual support, analytics and API entitlements) are planned, not sold as implemented. Dates are current demo dates, not the selected scenario year.

Revenue calculator: default 70 Standard / 25 Pro / 5 Max, 2027, monthly = €2,070 MRR and €24,840 ARR; 2028+ = €2,550 MRR. Annual mode spreads ten monthly fees over twelve months. €3/store/month and 1.5% + €0.25 per transaction are planning assumptions, not verified processor prices. The ROI calculator is hypothetical. No real financial or customer information is collected.

Tests: python manage.py test fitting (Docker build also runs this); npm run build in frontend. Production uses same-origin /api/billing/ and /api/billing/action/ with CSRF. Before live billing, add authenticated retailer accounts, tenant authorization, plan enforcement, real trial rules, payment provider webhooks, idempotency, billing/tax/legal review and persistent database.
