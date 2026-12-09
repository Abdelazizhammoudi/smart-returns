# Revenue demonstration (MVP 0.2, guided screens)

All routes use the same Django-backed browser session. They are separate React views with direct server routes and browser back/forward support. No real charges, card data, retailer registration, or automatic renewals. Advanced package features remain planned.

| Route | Purpose |
| --- | --- |
| /pricing/ | Compare Standard, Pro and Max; choose order volume, pricing cohort and interval |
| /pricing/checkout/ | Review selected package and confirm trial or plan change (query parameters from plans) |
| /pricing/subscription/ | Trial/active/pilot/cancelled status, payment history, change and reset |
| /pricing/payment/ | Explicit simulation of end-of-trial payment, success or decline |
| /pricing/pilot/ | First-four-store pilot offer and simulated approval |
| /retailer/ | Retailer workspace: catalog and size charts |
| /retailer/savings/ | Retailer return-savings calculator |
| /management/revenue/ | Smart Returns management revenue simulator (public demo only) |
| /pricing/analytics/ | Legacy URL, opens management simulator only |

## Defence rehearsal

Open /pricing/. If an old account exists, open My subscription and Reset demo. Enter 400 monthly orders, choose 2027, select Annual billing and choose Pro (€290/year). Checkout shows €0 due today; click Activate free trial. Subscription shows Trial active. Click Simulate trial ending; then Simulate declined payment or Simulate successful payment. Success returns to the subscription page with the €290 simulated history. Change plan or cancel/reset from subscription. Pilot is separate. Management revenue simulator defaults to 70/25/5 stores: €2,070 MRR, €24,840 ARR, €1,713.95 monthly contribution before fixed costs. With 2028+ all stores: €2,550 MRR. Retailer savings (separate page) default: 3 avoided returns × €19 − €15 Standard monthly = €42 hypothetical net savings. These are not real outcomes.

## Source alignment and limitations

Stage 2 report §2.2, presentation slides 27–28 and 32. Max is capped at 5,000 following slide 28. Existing 2027 cohort is retained during a demo change. The new cohort can be selected before creating a subscription. All plans are presented although launch emphasis is Standard. Annual price equals ten monthly fees. Paid plan changes begin a new simulated cycle without proration. Trial conversion occurs immediately when simulated; dates reflect actual demo date, not selected cohort. A pilot is fictional and no real capacity is allocated.

Tests: existing Django fitting/billing test suite is executed during Docker build. Run npm run build and verify routes, refresh, browser back/forward, direct links without a plan, successful/declined payment, cancel/reset, and shopper fitting room. Before live billing, add tenant authentication/authorization, actual trial enforcement, payment provider webhooks, idempotency, billing/tax/legal review and persistent database.

Role separation is navigational for the university demo, not authentication or authorization. The management demo is clearly marked public and contains no actual business data. Django staff administration remains separate. Retailer savings inputs are independent of management simulation inputs.

## MVP 0.3 — feature activation
Slide 28 is the feature contract; slide 39 is the shopper flow. Public free preview and Standard use height/weight and synthetic nearest-neighbor kept-size examples. Pro/Max unlock optional direct measurements, a rotatable geometric 3D mesh, fit zones, category statistics, color customization and support chat simulation. Max adds seven supported core-widget languages, multiple fictional session stores, a gated JSON catalog endpoint, generated CSV savings report, priority support simulation and onboarding checklist. No real verified reviews, physical cloth simulation, multilingual full-app translation, live support, real retailer tenants, or actual payment provider. Basic statistics and report figures are fictional scenarios. All trials unlock selected features; simulated successful payment maintains access. Cancellation/reset removes capabilities; downgrade removes higher-tier capabilities. The legacy direct-measurement recommendation endpoint is now gated. Public free shoppers are not charged; the browser session represents the merchant widget configuration. No real order cap enforcement or automatic billing.
Rehearse: free preview → Standard trial/payment → retailer tools → Pro change/payment → fitting room and 3D fit map → Max change/payment → multi-store, API and report. Check downgrade/cancel and direct API 403. Tests added in fitting/test_prototype.py; full build and browser QA pending until Render confirms deployment.

## MVP 0.4
Payment-only access for paid demo features (free approved pilot exception). Standard adds a front-view live preview, an intentional demonstration extension of slide 28; Pro and Max include rotation and zone fit. Trial registration remains free but does not grant paid tools in this demonstration, at the user's request. Direct checkout purchase simulates payment immediately. Body geometry uses tapered ring surfaces and animated interpolation; recommendation and fit colors are recalculated on submission. Retailer dashboard shows only authorized tabs, separates support and customization, and displays synthetic return charts. Widget languages are available via a button in settings. Support chat replies are deterministic demo answers, not AI or live agents. No actual payment, live tenant, or validated body model.