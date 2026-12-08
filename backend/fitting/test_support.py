import uuid
from django.contrib.auth import get_user_model
from django.test import TestCase, Client, override_settings
from .models import SupportTicket

@override_settings(SAAS_REGISTRATION_ENABLED=True,SAAS_RESTRICT_SIGNUP=False,SAAS_SANDBOX=True)
class SupportTests(TestCase):
    def post(self,c,path,**data):
        return c.post("/api/saas/"+path+"/",data,content_type="application/json")
    def register(self,email):
        c=Client()
        self.assertEqual(self.post(c,"register",name="Test",email=email,password="Forest-Moon-295!Safe",role="retailer").status_code,201)
        return c
    def pay(self,c,plan):
        self.assertEqual(self.post(c,"subscription",action="purchase",plan=plan,interval="monthly",request_id=str(uuid.uuid4())).status_code,201)
    def test_support_tiers_and_thread_isolation(self):
        a=self.register("support-a@example.com");b=self.register("support-b@example.com")
        self.assertEqual(self.post(a,"support",subject="Help",message="Test question").status_code,403)
        self.pay(a,"standard")
        t=self.post(a,"support",subject="Help",message="Test question").json()["ticket"]
        self.assertFalse(t["priority"])
        path=f"support/{t['id']}"
        self.assertEqual(b.get("/api/saas/"+path+"/").status_code,404)
        self.assertEqual(self.post(b,path,action="reply",message="Intrusion").status_code,404)
        self.assertEqual(self.post(a,"support/assistant",topic="avatar").status_code,403)
        self.pay(a,"pro")
        self.assertEqual(self.post(a,"support/assistant",topic="avatar").status_code,200)
        self.pay(a,"max")
        self.assertTrue(self.post(a,"support",subject="Priority",message="Test").json()["ticket"]["priority"])
        admin=get_user_model().objects.create_superuser(username="supportadmin",email="staff@example.com",password="Forest-Admin-390!")
        c=Client();c.force_login(admin)
        self.assertEqual(len(c.get("/api/saas/support/").json()["tickets"]),2)
        r=self.post(c,path,action="reply",message="Here is the answer.").json()["ticket"]
        self.assertEqual(r["status"],"answered")
        self.assertEqual(r["messages"][-1]["sender"],"admin")
        self.post(a,"logout")
        self.assertEqual(self.post(a,"login",email="support-a@example.com",password="Forest-Moon-295!Safe").status_code,200)
        self.assertEqual(a.get("/api/saas/"+path+"/").json()["ticket"]["messages"][-1]["text"],"Here is the answer.")
        self.post(a,"subscription",action="cancel")
        self.assertEqual(self.post(a,path,action="reply",message="More").status_code,403)
        self.assertEqual(a.get("/api/saas/"+path+"/").status_code,200)
        self.assertEqual(self.post(c,path,action="close").json()["ticket"]["status"],"closed")
        self.assertEqual(self.post(c,path,action="reply",message="Closed").status_code,409)
