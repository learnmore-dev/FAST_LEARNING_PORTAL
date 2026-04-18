import random
import datetime
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from django.utils import timezone
from enquiries.models import Attendance, Leave


class Command(BaseCommand):
    help = 'Generate dummy attendance and leave for April 2026 (with weekends)'

    def handle(self, *args, **options):
        YEAR, MONTH = 2026, 4  # Current month
        USERS = ['raj.sharma', 'priya.verma', 'amit.kumar', 'neha.gupta']

        # ── Users banao ──────────────────────────────────────────
        for uname in USERS:
            user, created = User.objects.get_or_create(username=uname)
            user.set_password('test123')
            user.save()
            status = 'created' if created else 'already exists'
            self.stdout.write(self.style.SUCCESS(f'[OK] {uname} ({status})'))

        # ── Purana data clear karo ───────────────────────────────
        att_deleted = Attendance.objects.filter(
            created_at__year=YEAR, created_at__month=MONTH
        ).delete()
        leave_deleted = Leave.objects.filter(
            from_date__year=YEAR, from_date__month=MONTH
        ).delete()
        self.stdout.write(
            f'[DELETE] Cleared {att_deleted[0]} attendance, {leave_deleted[0]} leaves\n'
        )

        first_day = datetime.date(YEAR, MONTH, 1)
        # April ke aaj tak ke din (17 April 2026)
        today = datetime.date.today()
        last_day = today if (today.year == YEAR and today.month == MONTH) else datetime.date(YEAR, MONTH + 1, 1) - datetime.timedelta(days=1)

        for user in User.objects.filter(username__in=USERS):
            self.stdout.write(f'\n--- {user.username} ---')

            for day_offset in range((last_day - first_day).days + 1):
                current_date = first_day + datetime.timedelta(days=day_offset)

                # Weekend skip NAHI — sabhi din attendance lagegi
                # (purani line hatai: if current_date.weekday() >= 5: continue)

                r = random.random()

                if r < 0.70:
                    # ── Present ──────────────────────────────────
                    in_h = random.randint(9, 10)
                    in_m = random.randint(0, 59)
                    out_h = in_h + random.randint(7, 9)
                    out_m = random.randint(0, 59)

                    # 24 ghante se zyada na ho
                    if out_h >= 24:
                        out_h = 23
                        out_m = 59

                    in_time = timezone.make_aware(
                        datetime.datetime(YEAR, MONTH, current_date.day, in_h, in_m)
                    )
                    out_time = timezone.make_aware(
                        datetime.datetime(YEAR, MONTH, current_date.day, out_h, out_m)
                    )

                    if out_time <= in_time:
                        out_time = in_time + datetime.timedelta(hours=8)

                    Attendance.objects.create(user=user, action='IN',  created_at=in_time)
                    Attendance.objects.create(user=user, action='OUT', created_at=out_time)
                    self.stdout.write(
                        f'  {current_date} ({current_date.strftime("%a")}): '
                        f'Present | IN {in_h:02d}:{in_m:02d} -> OUT {out_h:02d}:{out_m:02d}'
                    )

                elif r < 0.85:
                    # ── Leave ─────────────────────────────────────
                    lt = random.choice(['CL', 'SL', 'EL', 'OH'])
                    st = random.choice(['approved', 'pending', 'rejected'])
                    Leave.objects.create(
                        user=user,
                        leave_type=lt,
                        from_date=current_date,
                        to_date=current_date,
                        duration='FULL',
                        reason='Auto generated leave',
                        status=st,
                    )
                    self.stdout.write(
                        f'  {current_date} ({current_date.strftime("%a")}): '
                        f'Leave ({lt}, {st})'
                    )

                else:
                    # ── Absent ────────────────────────────────────
                    self.stdout.write(
                        f'  {current_date} ({current_date.strftime("%a")}): Absent'
                    )

        # ── Final Summary ────────────────────────────────────────
        att_count   = Attendance.objects.filter(created_at__year=YEAR,  created_at__month=MONTH).count()
        leave_count = Leave.objects.filter(from_date__year=YEAR, from_date__month=MONTH).count()

        self.stdout.write('\n' + '='*50)
        self.stdout.write(self.style.SUCCESS(
            f'[DONE]\n'
            f'   Attendance records : {att_count}\n'
            f'   Leave records      : {leave_count}\n'
            f'   Users              : {", ".join(USERS)}\n'
            f'   Password           : test123\n'
            f'   Month              : April 2026 (with weekends)\n'
        ))
