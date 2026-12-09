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

    def test_widget_settings_and_avatar_downgrade(self):
        a=self.register("widget-settings@example.com"); b=self.register("other-settings@example.com")
        sid=self.post(a,"store",name="Brand").json()["id"]
        pid=self.post(a,"catalog/action",action="create_product",store_id=sid,name="Tee",sku="T-1",category="tee").json()["id"]
        self.post(a,"catalog/action",action="save_size",product_id=pid,label="M",measurements={"chest":102,"waist":98,"shoulder":44})
        endpoint=f"store/{sid}/widget"
        def purchase(plan):
            self.assertEqual(self.post(a,"subscription",action="purchase",plan=plan,interval="monthly",request_id=str(uuid.uuid4())).status_code,201)
        purchase("standard")
        self.assertEqual(a.get("/api/saas/"+endpoint+"/").status_code,403)
        self.assertEqual(self.post(a,"catalog/action",action="publish",product_id=pid).status_code,200)
        c=Client()
        path=f"/api/widget/{sid}/{pid}/"
        self.assertFalse(c.get(path).json()["settings"]["avatar"])
        self.assertFalse(c.get(path).json()["advanced"])
        result=c.post(path+"advice/",{"height":175,"weight":70},content_type="application/json").json()
        self.assertNotIn("body",result)
        self.assertNotIn("variants",result)
        purchase("pro")
        self.assertEqual(self.post(b,endpoint,color="#263f69",language="it").status_code,404)
        self.assertEqual(self.post(a,endpoint,color="#263f69",language="fr").status_code,400)
        self.assertEqual(self.post(a,endpoint,color="#263f69",language="it").status_code,200)
        self.assertTrue(c.get(path).json()["settings"]["avatar"])
        self.assertEqual(c.get(path).json()["settings"]["color"],"#263f69")
        self.assertEqual(c.get(path).json()["settings"]["language"],"it")
        self.post(a,"logout")
        self.assertEqual(self.post(a,"login",email="widget-settings@example.com",password="Forest-Moon-295!Safe").status_code,200)
        self.assertEqual(a.get("/api/saas/"+endpoint+"/").json()["language"],"it")
        purchase("max")
        self.assertEqual(self.post(a,endpoint,color="#263f69",language="fr").status_code,200)
        purchase("standard")
        settings=c.get(path).json()["settings"]
        self.assertFalse(settings["avatar"])
        self.assertEqual(settings["color"],"#245943")
        self.assertEqual(settings["languages"],["en"])
        self.assertEqual(self.post(a,endpoint,color="#263f69",language="it").status_code,403)
