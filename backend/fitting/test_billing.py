from datetime import date
from django.test import TestCase, Client
from .billing import plan_quote, add_months

class BillingDemoTests(TestCase):
    def post(self, action, **kwargs):
        return self.client.post("/api/billing/action/", {"action": action, **kwargs}, content_type="application/json")

    def test_prices(self):
        for plan, a, b in [("standard",15,19), ("pro",29,35), ("max",59,69)]:
            for cohort, monthly in [("2027",a), ("2028+",b)]:
                self.assertEqual(plan_quote(plan,cohort,"monthly")["amount_eur"], monthly)
                self.assertEqual(plan_quote(plan,cohort,"annual")["amount_eur"], monthly*10)
        self.assertEqual(add_months(date(2027,1,31),1), date(2027,2,28))

    def test_trial_payment_and_cancel(self):
        r=self.post("trial",plan="pro",cohort="2027",interval="annual")
        self.assertEqual(r.status_code,200)
        self.assertEqual(r.json()["subscription"]["status"],"trial")
        self.assertEqual(self.post("decline").json()["subscription"]["status"],"trial")
        s=self.post("pay").json()["subscription"]
        self.assertEqual(s["status"],"active")
        self.assertEqual(s["history"][-1]["amount_eur"],290)
        self.assertEqual(self.post("pay").status_code,400)
        s=self.post("change",plan="max",interval="monthly",cohort="2028+").json()["subscription"]
        self.assertEqual(s["amount_eur"],59)
        self.assertEqual(s["cohort"],"2027")
        self.assertEqual(self.post("cancel").json()["subscription"]["status"],"cancelled")
        self.assertIsNone(self.post("reset").json()["subscription"])

    def test_invalid_and_pilot(self):
        self.assertEqual(self.post("trial",plan="bad",cohort="2027",interval="monthly").status_code,400)
        s=self.post("pilot",plan="standard",cohort="2027",interval="monthly").json()["subscription"]
        self.assertEqual(s["status"],"pilot")
        self.assertIsNone(s["next_date"])
        self.assertEqual(self.post("pay").status_code,400)
        self.assertIsNone(Client().get("/api/billing/").json()["subscription"])

    def test_csrf(self):
        client=Client(enforce_csrf_checks=True)
        client.get("/api/billing/")
        self.assertEqual(client.post("/api/billing/action/",{"action":"reset"},content_type="application/json").status_code,403)
