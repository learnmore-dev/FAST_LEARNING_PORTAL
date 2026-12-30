from django.db import migrations


def keep_manyata_and_veeranpalaya_separate(apps, schema_editor):
    # Manyata and Veeranpalaya are separate branches.
    # This migration intentionally does not merge them.
    pass


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ("enquiries", "0008_alter_leave_leave_type"),
    ]

    operations = [
        migrations.RunPython(keep_manyata_and_veeranpalaya_separate, noop_reverse),
    ]
