from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from fitting.models import Store, Product, ProductSize

class Command(BaseCommand):
    help = 'Create fictional store and sample non-stretch garments.'
    def handle(self, *args, **kwargs):
        """Ensure the sample retailer and garment catalog exist for the fitting preview."""
        user, created = get_user_model().objects.get_or_create(username='demo-owner')
        if created:
            user.set_unusable_password(); user.save()
        store, _ = Store.objects.get_or_create(name='Studio Essentials (demo)', owner=user)
        entries = [
            ('TEE-01','Everyday cotton T-shirt','tee','Cotton • modelled as non-stretch','A classic crew-neck tee.', [(94,90,42),(102,98,44),(110,106,46),(118,114,48)]),
            ('TR-01','Straight-leg trousers','trousers','Woven cotton • non-stretch','A straight-leg everyday cut.', [(76,94,56,76),(84,102,60,78),(92,110,64,80),(100,118,68,82)])]
        for sku,name,cat,fabric,desc,rows in entries:
            product, _ = Product.objects.update_or_create(store=store,sku=sku,defaults={'name':name,'category':cat,'fabric':fabric,'description':desc,'published':True})
            keys = ('chest','waist','shoulder') if cat=='tee' else ('waist','hips','thigh','inseam')
            for label,values in zip(('S','M','L','XL'),rows):
                size, _ = ProductSize.objects.get_or_create(product=product,label=label,defaults={'measurements':dict(zip(keys,values))})
                size.full_clean()
        self.stdout.write(self.style.SUCCESS('Demo catalog ready.'))
