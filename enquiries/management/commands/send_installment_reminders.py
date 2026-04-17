# File path: your_app/management/commands/send_installment_reminders.py
#
# Folder structure banana padega agar nahi hai:
#   your_app/
#     management/
#       __init__.py
#       commands/
#         __init__.py
#         send_installment_reminders.py
#
# Cron setup (daily subah 9 baje):
#   0 9 * * * /path/to/venv/bin/python /path/to/manage.py send_installment_reminders
#
# Ya EC2 mein crontab -e se add karo:
#   0 9 * * * cd /home/ubuntu/your_project && source venv/bin/activate && python manage.py send_installment_reminders >> /tmp/installment_reminders.log 2>&1

from django.core.management.base import BaseCommand
from django.utils.timezone import localdate
from enquiries.views import _send_reminders_for_date


class Command(BaseCommand):
    help = 'Aaj due installments ke liye email + WhatsApp reminders bhejo'

    def add_arguments(self, parser):
        # Optional: specific date ke liye test karo
        parser.add_argument(
            '--date',
            type=str,
            help='Date in YYYY-MM-DD format (default: today)',
        )

    def handle(self, *args, **options):
        date_str = options.get('date')
        if date_str:
            from datetime import date
            year, month, day = date_str.split('-')
            target_date = date(int(year), int(month), int(day))
        else:
            target_date = localdate()

        self.stdout.write(f"📅 Checking installments due on: {target_date}")

        count = _send_reminders_for_date(target_date)

        if count:
            self.stdout.write(
                self.style.SUCCESS(f"✅ {count} reminder(s) sent successfully for {target_date}")
            )
        else:
            self.stdout.write(f"ℹ️  No pending installments due on {target_date}")