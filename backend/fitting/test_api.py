from django.test import TestCase, Client
from django.contrib.auth import get_user_model
from django.core.management import call_command
from .models import Product, Feedback

class ApiTests(TestCase):
    @classmethod
    def setUpTestData(cls): call_command('seed_demo')
    def setUp(self):
        self.product=Product.objects.get(sku='TEE-01')
        self.body={'height':175,'chest':94,'waist':88,'shoulder':44}
        self.client=Client(enforce_csrf_checks=True)
        self.client.get('/api/products/')
        self.headers={'HTTP_X_CSRFTOKEN':self.client.cookies['csrftoken'].value}
        self.post('/api/billing/action/',{'action':'purchase','plan':'pro','cohort':'2027','interval':'monthly'})
    def post(self,path,data): return self.client.post(path,data,content_type='application/json',**self.headers)
    def test_catalog(self): self.assertEqual(len(self.client.get('/api/products/').json()['products']),2)
    def test_recommend(self):
        r=self.post('/api/recommend/',{'product_id':self.product.id,'body':self.body,'preference':'regular'})
        self.assertEqual(r.status_code,200); self.assertEqual(r.json()['recommended_size'],'M')
    def test_invalid_input(self): self.assertEqual(self.post('/api/recommend/',{'product_id':self.product.id,'body':{}}).status_code,400)
    def test_csrf(self): self.assertEqual(self.client.post('/api/recommend/',{},content_type='application/json').status_code,403)
    def test_feedback(self):
        sid=self.product.sizes.first().id
        self.assertEqual(self.post('/api/feedback/',{'variant_id':sid,'outcome':'good'}).status_code,201)
        self.assertEqual(self.post('/api/feedback/',{'variant_id':sid,'outcome':'good'}).status_code,409)
        self.assertEqual(Feedback.objects.count(),1)
