import uuid
from django.contrib.auth import get_user_model
from django.test import TestCase, Client, override_settings
from django.utils import timezone
from .models import PaymentRecord
User=get_user_model()

@override_settings(SAAS_SANDBOX=True, SAAS_REGISTRATION_ENABLED=True)
class SaaSFoundationTests(TestCase):
    def post(self,c,path,**data): return c.post("/api/saas/"+path+"/",data,content_type="application/json")
    def register(self,email,role="retailer"):
        c=Client()
        self.assertEqual(self.post(c,"register",name="Alex",email=email,password="Forest-Moon-295!Safe",role=role).status_code,201)
        return c
    def test_role_isolation_and_persistence(self):
        a=self.register("a@example.com");b=self.register("b@example.com")
        guest=Client()
        self.assertEqual(guest.get("/api/saas/retailer/").status_code,403)
        self.assertEqual(a.get("/api/saas/staff/").status_code,403)
        self.assertEqual(self.post(guest,"register",name="Admin",email="x@example.com",password="Forest-Moon-295!Safe",role="admin").status_code,400)
        sid=self.post(a,"store",name="A Store").json()["id"]
        self.assertEqual(self.post(b,"order",store_id=sid,external_ref="1",amount_cents=1000,ordered_at=str(timezone.localdate())).status_code,404)
        self.assertEqual(self.post(a,"order",store_id=sid,external_ref="1",buyer_ref="customer-1",amount_cents=1000,ordered_at=str(timezone.localdate())).status_code,201)
        self.assertEqual(b.get("/api/saas/retailer/").json()["orders"],[])
        key=str(uuid.uuid4())
        self.assertEqual(self.post(a,"subscription",action="purchase",plan="max",interval="monthly",request_id=key).status_code,201)
        self.assertEqual(self.post(a,"subscription",action="purchase",plan="max",interval="monthly",request_id=key).status_code,200)
        self.assertEqual(PaymentRecord.objects.count(),1)
        self.post(a,"logout")
        self.assertEqual(self.post(a,"login",email="a@example.com",password="Forest-Moon-295!Safe").status_code,200)
        self.assertEqual(len(a.get("/api/saas/retailer/").json()["payments"]),1)
        self.assertEqual(len(a.get("/api/saas/retailer/").json()["orders"]),1)
        shopper=self.register("s@example.com","shopper")
        self.assertEqual(shopper.get("/api/saas/retailer/").status_code,403)
        admin=User.objects.create_superuser(username="admin",email="admin@example.com",password="Admin-Moon-298!")
        c=Client();c.force_login(admin)
        self.assertEqual(c.get("/api/saas/staff/").status_code,200)
    def test_csrf(self):
        c=Client(enforce_csrf_checks=True)
        self.assertEqual(self.post(c,"register",name="A",email="a@example.com",password="Forest-Moon-295!Safe",role="retailer").status_code,403)

    @override_settings(SAAS_LEGACY_DEMO=False)
    def test_legacy_payment_disabled(self):
        c=Client()
        self.assertEqual(c.post("/api/billing/action/",{"action":"purchase","plan":"max","cohort":"2027","interval":"monthly"},content_type="application/json").status_code,403)
    @override_settings(SAAS_SANDBOX=False)
    def test_sandbox_disabled(self):
        c=self.register("sandbox@example.com")
        self.assertEqual(self.post(c,"subscription",action="purchase",plan="max",interval="monthly",request_id=str(uuid.uuid4())).status_code,503)
        self.assertEqual(PaymentRecord.objects.count(),0)

    def test_catalog_isolation(self):
        a=self.register("catalog-a@example.com")
        b=self.register("catalog-b@example.com")
        sid=self.post(a,"store",name="A Store").json()["id"]
        args={"action":"create_product","store_id":sid,"name":"Basic tee","sku":"TEST-1","category":"tee","fabric":"Cotton"}
        self.assertEqual(self.post(b,"catalog/action",**args).status_code,404)
        pid=self.post(a,"catalog/action",**args).json()["id"]
        data={"action":"save_size","product_id":pid,"label":"M","measurements":{"chest":102,"waist":98,"shoulder":44}}
        self.assertEqual(self.post(b,"catalog/action",**data).status_code,404)
        self.assertEqual(self.post(a,"catalog/action",**data).status_code,200)
        self.assertEqual(a.get("/api/saas/catalog/").json()["products"][0]["sizes"][0]["label"],"M")
        self.assertEqual(b.get("/api/saas/catalog/").json()["products"],[])

    def test_public_widget_owner_permissions(self):
        a=self.register("widget-a@example.com")
        b=self.register("widget-b@example.com")
        sid=self.post(a,"store",name="A Store").json()["id"]
        pid=self.post(a,"catalog/action",action="create_product",store_id=sid,name="Tee",sku="W-1",category="tee").json()["id"]
        self.post(a,"catalog/action",action="save_size",product_id=pid,label="M",measurements={"chest":102,"waist":98,"shoulder":44})
        self.assertEqual(self.post(a,"catalog/action",action="publish",product_id=pid).status_code,403)
        self.post(a,"subscription",action="purchase",plan="standard",interval="monthly",request_id=str(uuid.uuid4()))
        self.assertEqual(self.post(b,"catalog/action",action="publish",product_id=pid).status_code,404)
        self.assertEqual(self.post(a,"catalog/action",action="publish",product_id=pid).status_code,200)
        c=Client()
        path=f"/api/widget/{sid}/{pid}/"
        self.assertEqual(c.get(path).status_code,200)
        self.assertFalse(c.get(path).json()["advanced"])
        self.assertEqual(c.post(path+"advice/",{"height":175,"weight":70,"measurements":{"chest":94}},content_type="application/json").status_code,403)
        r=c.post(path+"advice/",{"height":175,"weight":70},content_type="application/json")
        self.assertEqual(r.status_code,200)
        self.assertEqual(r.json()["recommended_size"],"M")
        self.post(a,"subscription",action="purchase",plan="pro",interval="monthly",request_id=str(uuid.uuid4()))
        self.assertTrue(c.get(path).json()["advanced"])
        self.post(a,"subscription",action="cancel")
        self.assertEqual(c.get(path).status_code,404)

    def test_order_csv_import(self):
        a=self.register("import-a@example.com")
        b=self.register("import-b@example.com")
        sid=self.post(a,"store",name="A Store").json()["id"]
        raw="external_ref,buyer_ref,amount_eur,ordered_at,status\nORDER-1,CUST-1,49.90,"+str(timezone.localdate())+",kept\n"
        self.assertEqual(self.post(b,"orders/import",store_id=sid,csv=raw).status_code,404)
        self.assertEqual(self.post(a,"orders/import",store_id=sid,csv=raw).json()["created"],1)
        self.assertEqual(self.post(a,"orders/import",store_id=sid,csv=raw).json()["skipped_existing"],1)
        bad=raw+"ORDER-2,CUST-2,-10,"+str(timezone.localdate())+",returned\n"
        self.assertEqual(self.post(a,"orders/import",store_id=sid,csv=bad).status_code,400)
        self.assertEqual(len(a.get("/api/saas/retailer/").json()["orders"]),1)
