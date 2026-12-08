from django.db import migrations, models

class Migration(migrations.Migration):
    dependencies=[("fitting","0003_authbucket")]
    operations=[
        migrations.AddField(model_name="store",name="widget_color",field=models.CharField(max_length=7,default="#245943")),
        migrations.AddField(model_name="store",name="widget_language",field=models.CharField(max_length=2,default="en")),
    ]
