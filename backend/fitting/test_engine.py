import unittest
from .engine import recommend, validate_body

class FitTests(unittest.TestCase):
    def setUp(self):
        self.body={'height':175,'chest':94,'waist':88,'shoulder':44}
        self.sizes=[{'id':i,'label':s,'measurements':dict(zip(('chest','waist','shoulder'),v))} for i,s,v in [(1,'S',(94,90,42)),(2,'M',(102,98,44)),(3,'L',(110,106,46))]]
    def test_good_match(self):
        r=recommend('tee',self.body,self.sizes)
        self.assertEqual(r['recommended_size'],'M'); self.assertTrue(r['has_good_match'])
    def test_tight_chest(self):
        r=recommend('tee',self.body,self.sizes)
        s=next(v for v in r['results'] if v['size']=='S')
        self.assertEqual(s['zones'][0]['status'],'tight')
    def test_no_match(self):
        r=recommend('tee',{**self.body,'chest':150},self.sizes)
        self.assertFalse(r['has_good_match'])
    def test_missing(self):
        with self.assertRaises(ValueError): validate_body('tee',{'height':175})
    def test_nan(self):
        with self.assertRaises(ValueError): validate_body('tee',{**self.body,'waist':float('nan')})
    def test_empty(self):
        with self.assertRaises(ValueError): recommend('tee',self.body,[])
    def test_bad_preference(self):
        with self.assertRaises(ValueError): recommend('tee',self.body,self.sizes,'other')
    def test_trousers_length(self):
        r=recommend('trousers',{'height':175,'waist':80,'hips':95,'thigh':55,'inseam':85},[{'id':1,'label':'M','measurements':{'waist':84,'hips':102,'thigh':60,'inseam':78}}])
        self.assertEqual(r['results'][0]['zones'][-1]['status'],'short')
        self.assertFalse(r['has_good_match'])
