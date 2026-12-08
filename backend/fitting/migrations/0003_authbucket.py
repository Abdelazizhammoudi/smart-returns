from django.db import migrations, models

class Migration(migrations.Migration):
    dependencies=[("fitting","0002_saas_foundation")]
    operations=[migrations.CreateModel(name="AuthBucket",fields=[
        ("key",models.CharField(max_length=64,primary_key=True,serialize=False)),
        ("count",models.PositiveIntegerField(default=0)),
        ("expires_at",models.DateTimeField(db_index=True)),
    ])]
