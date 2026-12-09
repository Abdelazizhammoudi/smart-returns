from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):
    dependencies=[("fitting","0004_store_widget_settings"),migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations=[
        migrations.CreateModel(name="SupportTicket",fields=[
            ("id",models.BigAutoField(auto_created=True,primary_key=True,serialize=False,verbose_name="ID")),
            ("subject",models.CharField(max_length=120)),("priority",models.BooleanField(default=False)),
            ("status",models.CharField(choices=[("open","Open"),("answered","Answered"),("closed","Closed")],default="open",max_length=12)),
            ("created_at",models.DateTimeField(auto_now_add=True)),("updated_at",models.DateTimeField(auto_now=True)),
            ("owner",models.ForeignKey(on_delete=django.db.models.deletion.CASCADE,related_name="support_tickets",to=settings.AUTH_USER_MODEL))]),
        migrations.CreateModel(name="SupportMessage",fields=[
            ("id",models.BigAutoField(auto_created=True,primary_key=True,serialize=False,verbose_name="ID")),
            ("sender",models.CharField(choices=[("retailer","Retailer"),("admin","Support")],max_length=12)),
            ("text",models.TextField(max_length=2000)),("created_at",models.DateTimeField(auto_now_add=True)),
            ("ticket",models.ForeignKey(on_delete=django.db.models.deletion.CASCADE,related_name="messages",to="fitting.supportticket"))])
    ]
