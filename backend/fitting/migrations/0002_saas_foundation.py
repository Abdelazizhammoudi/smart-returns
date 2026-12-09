from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):
    dependencies=[("fitting","0001_initial"),migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations=[
        migrations.CreateModel(name="AccountProfile",fields=[
            ("id",models.BigAutoField(auto_created=True,primary_key=True,serialize=False,verbose_name="ID")),
            ("role",models.CharField(choices=[("shopper","Shopper"),("retailer","Retailer")],max_length=12)),
            ("created_at",models.DateTimeField(auto_now_add=True)),
            ("user",models.OneToOneField(on_delete=django.db.models.deletion.CASCADE,related_name="smart_profile",to=settings.AUTH_USER_MODEL))]),
        migrations.CreateModel(name="RetailSubscription",fields=[
            ("id",models.BigAutoField(auto_created=True,primary_key=True,serialize=False,verbose_name="ID")),
            ("plan",models.CharField(max_length=12)),("cohort",models.CharField(max_length=8)),("interval",models.CharField(max_length=8)),
            ("amount_cents",models.PositiveIntegerField()),("status",models.CharField(default="active",max_length=12)),
            ("ends_at",models.DateField()),("updated_at",models.DateTimeField(auto_now=True)),
            ("owner",models.OneToOneField(on_delete=django.db.models.deletion.PROTECT,related_name="retail_subscription",to=settings.AUTH_USER_MODEL))]),
        migrations.CreateModel(name="PaymentRecord",fields=[
            ("id",models.BigAutoField(auto_created=True,primary_key=True,serialize=False,verbose_name="ID")),
            ("plan",models.CharField(max_length=12)),("interval",models.CharField(max_length=8)),("amount_cents",models.PositiveIntegerField()),
            ("currency",models.CharField(default="EUR",max_length=3)),("status",models.CharField(default="simulated",max_length=16)),
            ("reference",models.CharField(max_length=64,unique=True)),("created_at",models.DateTimeField(auto_now_add=True)),
            ("owner",models.ForeignKey(on_delete=django.db.models.deletion.PROTECT,related_name="subscription_payments",to=settings.AUTH_USER_MODEL))]),
        migrations.CreateModel(name="RetailOrder",fields=[
            ("id",models.BigAutoField(auto_created=True,primary_key=True,serialize=False,verbose_name="ID")),
            ("external_ref",models.CharField(max_length=100)),("buyer_ref",models.CharField(blank=True,help_text="Pseudonymous reference from the retailer, not an email address.",max_length=100)),
            ("amount_cents",models.PositiveIntegerField()),
            ("status",models.CharField(choices=[("placed","Placed"),("kept","Kept"),("returned","Returned")],default="placed",max_length=12)),
            ("ordered_at",models.DateField()),("created_at",models.DateTimeField(auto_now_add=True)),
            ("store",models.ForeignKey(on_delete=django.db.models.deletion.PROTECT,related_name="tracked_orders",to="fitting.store"))],
            options={"constraints":[models.UniqueConstraint(fields=("store","external_ref"),name="unique_tracked_order")]})
    ]
