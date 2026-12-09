from django.test import TestCase, Client
from django.core.management import call_command
from .models import Product

class PrototypeTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_demo")
    def post(self,path,data):
        return self.client.post("/api/"+path+"/",data,content_type="application/json")
    def activate(self,plan):
        self.post("billing/action",{"action":"reset"})
        self.assertEqual(self.post("billing/action",{"action":"trial","plan":plan,"cohort":"2027","interval":"monthly"}).status_code,200)
        self.assertEqual(self.post("billing/action",{"action":"pay"}).status_code,200)
    def advice(self,**kwargs):
        return self.post("prototype/advise",{"product_id":Product.objects.get(sku="TEE-01").id,"height":175,"weight":70,**kwargs})
    def test_presentation_default_recommends_medium(self):
        # Regression test: the 180 cm / 75 kg sample tee must calculate size M.
        r=self.advice(height=180,weight=75)
        self.assertEqual(r.status_code,200)
        self.assertEqual(r.json()["recommended_size"],"M")
        self.assertTrue(r.json()["synthetic"])

    def test_free_preview(self):
        self.assertEqual(self.advice().status_code,200)
        self.assertFalse(self.advice().json()["advanced"])
        self.assertEqual(self.client.get("/api/prototype/stats/").status_code,403)
        self.assertEqual(self.advice(measurements={"chest":94}).status_code,403)
    def test_payment_required(self):
        r=self.post("billing/action",{"action":"trial","plan":"pro","cohort":"2027","interval":"monthly"})
        self.assertEqual(r.status_code,200)
        self.assertEqual(self.client.get("/api/prototype/profile/").json()["entitlement"]["features"],[])
        self.assertEqual(self.client.get("/api/prototype/stats/").status_code,403)
        self.assertEqual(self.advice(measurements={"chest":94}).status_code,403)
        self.post("billing/action",{"action":"decline"})
        self.assertFalse(self.advice().json()["advanced"])
        self.assertEqual(self.post("billing/action",{"action":"pay"}).status_code,200)
        self.assertTrue(self.advice().json()["advanced"])

    def test_direct_purchase(self):
        args={"action":"purchase","plan":"standard","cohort":"2027","interval":"monthly"}
        self.assertEqual(self.post("billing/action",args).json()["subscription"]["status"],"active")
        e=self.client.get("/api/prototype/profile/").json()["entitlement"]
        self.assertNotIn("basic_avatar",e["features"])
        self.assertNotIn("avatar",e["features"])
        self.assertNotIn("body",self.advice().json())
        self.assertNotIn("variants",self.advice().json())
        self.assertEqual(self.post("billing/action",args).status_code,400)

    def test_tiers_and_downgrade(self):
        self.activate("standard")
        self.assertEqual(self.client.get("/api/prototype/stats/").status_code,200)
        self.assertNotIn("rows",self.client.get("/api/prototype/stats/").json())
        self.assertEqual(self.client.get("/api/prototype/integration/").status_code,403)
        self.activate("pro")
        r=self.advice(measurements={"chest":94}).json()
        self.assertTrue(r["advanced"])
        self.assertIn("variants",r)
        self.assertIn("rows",self.client.get("/api/prototype/stats/").json())
        self.assertEqual(self.post("prototype/tools",{"action":"language","value":"fr"}).status_code,403)
        self.activate("max")
        self.assertEqual(self.client.get("/api/prototype/integration/").status_code,200)
        self.assertEqual(self.client.get("/api/prototype/report/").status_code,200)
        self.assertEqual(self.post("prototype/tools",{"action":"add_store","value":"Demo B"}).status_code,200)
        self.assertEqual(self.post("prototype/tools",{"action":"language","value":"fr"}).status_code,200)
        self.assertEqual(self.post("billing/action",{"action":"change","plan":"standard","interval":"monthly"}).status_code,200)
        self.assertEqual(self.client.get("/api/prototype/integration/").status_code,403)
        self.assertFalse(self.advice().json()["advanced"])
        self.assertEqual(self.client.get("/api/prototype/profile/").json()["workspace"]["language"],"en")
        self.post("billing/action",{"action":"cancel"})
        self.assertEqual(self.client.get("/api/prototype/stats/").status_code,403)
        self.assertEqual(Client().get("/api/prototype/stats/").status_code,403)
