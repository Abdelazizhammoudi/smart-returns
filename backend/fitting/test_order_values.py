"""Regression coverage for the monetary visualization endpoints."""
import uuid
from django.test import Client, TestCase, override_settings
from django.utils import timezone
from .models import RetailOrder, Store

@override_settings(SAAS_REGISTRATION_ENABLED=True, SAAS_RESTRICT_SIGNUP=False, SAAS_SANDBOX=True)
class OrderValueTests(TestCase):
    def post(self, client, path, **data):
        return client.post("/api/saas/"+path+"/",data,content_type="application/json")

    def account(self, email):
        client=Client()
        self.assertEqual(self.post(client,"register",name="Test",email=email,password="Forest-Moon-295!Safe",role="retailer").status_code,201)
        return client

    def buy(self, client, plan):
        self.assertEqual(self.post(client,"subscription",action="purchase",plan=plan,interval="monthly",request_id=str(uuid.uuid4())).status_code,201)

    def test_financial_scope_and_aggregation(self):
        a=self.account("values-a@example.com")
        b=self.account("values-b@example.com")
        first=self.post(a,"store",name="Primary").json()["id"]
        other=self.post(b,"store",name="Other tenant").json()["id"]
        self.assertIsNone(a.get("/api/saas/retailer/").json()["financial"])
        self.buy(a,"standard")
        self.assertEqual(a.get("/api/saas/retailer/").json()["financial"]["total_value_cents"],0)
        today=timezone.localdate()
        for i,(status,cents) in enumerate([("kept",6500),("returned",3500),("placed",2000)]):
            RetailOrder.objects.create(store_id=first,external_ref=str(i),status=status,amount_cents=cents,ordered_at=today)
        RetailOrder.objects.create(store_id=other,external_ref="other",status="returned",amount_cents=99999,ordered_at=today)
        expected={"orders":3,"total_value_cents":12000,"kept_value_cents":6500,"returned_value_cents":3500,"pending_value_cents":2000}
        self.assertEqual(a.get("/api/saas/retailer/").json()["financial"],expected)
        self.assertEqual(a.get("/api/saas/analytics/").status_code,403)
        self.buy(a,"pro")
        r=a.get("/api/saas/analytics/").json()
        for k,v in expected.items():
            self.assertEqual(r["summary"][k],v)
            self.assertEqual(r["months"][0][k],v)
        self.assertNotIn("stores",r)
        self.assertFalse(r["report_enabled"])
        self.buy(a,"max")
        second=self.post(a,"store",name="Second").json()["id"]
        RetailOrder.objects.create(store_id=second,external_ref="two",status="kept",amount_cents=5000,ordered_at=today)
        r=a.get("/api/saas/analytics/").json()
        self.assertTrue(r["report_enabled"])
        self.assertEqual(r["summary"]["total_value_cents"],17000)
        self.assertEqual(len(r["stores"]),2)
        self.assertEqual(sum(row["kept_value_cents"] for row in r["stores"]),11500)
        self.assertEqual(a.get("/api/saas/retailer/").json()["financial"]["total_value_cents"],17000)
        self.buy(a,"standard")
        self.assertEqual(a.get("/api/saas/retailer/").json()["financial"],expected)
        self.assertEqual(a.get("/api/saas/analytics/").status_code,403)
        self.post(a,"subscription",action="cancel")
        self.assertIsNone(a.get("/api/saas/retailer/").json()["financial"])
