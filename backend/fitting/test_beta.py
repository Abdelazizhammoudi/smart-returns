import uuid
from django.test import TestCase,Client,override_settings
from django.utils import timezone
from .auth_limits import consume

@override_settings(SAAS_REGISTRATION_ENABLED=True,SAAS_RESTRICT_SIGNUP=False,SAAS_SANDBOX=True)
class BetaTests(TestCase):
    def post(self,c,path,**data):
        return c.post("/api/saas/"+path+"/",data,content_type="application/json")
    def register(self,email):
        c=Client()
        self.assertEqual(self.post(c,"register",name="Test",email=email,password="Forest-Moon-295!Safe",role="retailer").status_code,201)
        return c
    @override_settings(SAAS_THROTTLE=True)
    def test_limit(self):
        self.assertTrue(consume("test","account",2,900))
        self.assertTrue(consume("test","account",2,900))
        self.assertFalse(consume("test","account",2,900))
        c=self.register("beta@example.com")
        self.post(c,"logout")
        for _ in range(12):
            self.assertEqual(self.post(c,"login",email="beta@example.com",password="wrong").status_code,401)
        self.assertEqual(self.post(c,"login",email="beta@example.com",password="wrong").status_code,429)
    def test_analytics_tier_and_scope(self):
        a=self.register("a-beta@example.com");b=self.register("b-beta@example.com")
        self.assertEqual(a.get("/api/saas/analytics/").status_code,403)
        for c in (a,b):
            sid=self.post(c,"store",name="Test shop").json()["id"]
            self.post(c,"order",store_id=sid,external_ref="1",amount_cents=1000,ordered_at=str(timezone.localdate()))
        self.post(a,"subscription",action="purchase",plan="pro",interval="monthly",request_id=str(uuid.uuid4()))
        r=a.get("/api/saas/analytics/").json()
        self.assertEqual(r["summary"]["orders"],1)
        self.assertFalse(r["report_enabled"])
        self.assertEqual(b.get("/api/saas/analytics/").status_code,403)
        self.post(a,"subscription",action="purchase",plan="max",interval="monthly",request_id=str(uuid.uuid4()))
        self.assertTrue(a.get("/api/saas/analytics/").json()["report_enabled"])
