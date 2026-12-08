from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):
    initial = True
    dependencies = [migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations = [
        migrations.CreateModel(name='Store', fields=[('id',models.BigAutoField(primary_key=True,serialize=False,auto_created=True,verbose_name='ID')),('name',models.CharField(max_length=120)),('website',models.URLField(blank=True)),('owner',models.ForeignKey(on_delete=django.db.models.deletion.PROTECT,related_name='stores',to=settings.AUTH_USER_MODEL))]),
        migrations.CreateModel(name='Product', fields=[('id',models.BigAutoField(primary_key=True,serialize=False,auto_created=True,verbose_name='ID')),('name',models.CharField(max_length=150)),('sku',models.CharField(max_length=80)),('category',models.CharField(max_length=20,choices=[('tee','T-shirt'),('trousers','Trousers')])),('fabric',models.CharField(max_length=120,blank=True)),('description',models.TextField(blank=True)),('published',models.BooleanField(default=False)),('store',models.ForeignKey(on_delete=django.db.models.deletion.CASCADE,related_name='products',to='fitting.store'))],options={'constraints':[models.UniqueConstraint(fields=('store','sku'),name='unique_store_sku')]}),
        migrations.CreateModel(name='ProductSize',fields=[('id',models.BigAutoField(primary_key=True,serialize=False,auto_created=True,verbose_name='ID')),('label',models.CharField(max_length=20)),('measurements',models.JSONField(default=dict,help_text='Actual garment dimensions in cm. T-shirt: chest, waist, shoulder. Trousers: waist, hips, thigh, inseam. Circumferences, not flat widths.')),('available',models.BooleanField(default=True)),('product',models.ForeignKey(on_delete=django.db.models.deletion.CASCADE,related_name='sizes',to='fitting.product'))],options={'ordering':['id'],'constraints':[models.UniqueConstraint(fields=('product','label'),name='unique_product_size')]}),
        migrations.CreateModel(name='Feedback',fields=[('id',models.BigAutoField(primary_key=True,serialize=False,auto_created=True,verbose_name='ID')),('outcome',models.CharField(max_length=20,choices=[('good','Fit well'),('tight','Too tight'),('loose','Too loose'),('other','Other')])),('created_at',models.DateTimeField(auto_now_add=True)),('size',models.ForeignKey(on_delete=django.db.models.deletion.CASCADE,related_name='feedback',to='fitting.productsize'))]),
    ]
