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
