from decimal import Decimal
from rest_framework import generics
from django.contrib.auth.models import User, Group
from django.db.models import Q
from django.utils.timezone import now, localtime, localdate, make_aware, is_naive
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
import requests as http_requests
import os
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
import datetime as dt_mod
from django.http import HttpResponse
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.platypus import Table, TableStyle
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
import io
import datetime
from django.utils.dateparse import parse_datetime
import pytz

def normalize_mobile(value):
    digits = "".join(ch for ch in str(value or "") if ch.isdigit())
    return digits[-10:] if len(digits) >= 10 else digits


def find_duplicate_by_mobile(model, mobile, exclude_id=None):
    target = normalize_mobile(mobile)
    if not target:
        return None
    qs = model.objects.all()
    if exclude_id:
        qs = qs.exclude(pk=exclude_id)
    for obj in qs.only("id", "mobile", "name"):
        if normalize_mobile(obj.mobile) == target:
            return obj
    return None


def duplicate_mobile_response(existing, label):
    return Response(
        {
            "error": f"Duplicate {label}: mobile {existing.mobile} already exists for {existing.name}.",
            "duplicate": True,
            "existing_id": existing.id,
        },
        status=status.HTTP_400_BAD_REQUEST,
    )


from .models import (
    Enquiry, EnquiryComment, CallLog, Attendance,
    Student, StudentPayment, Trainer,
    StudentTrainerAssignment, TrainerPayment, Leave, StudentInstallment
)
from .serializers import (
    UserSerializer, GroupSerializer, CreateUserSerializer,
    EnquirySerializer, EnquiryCommentSerializer,
    AttendanceSerializer, CallLogSerializer,
    StudentSerializer, StudentPaymentSerializer,
    TrainerSerializer,
    StudentTrainerAssignmentSerializer, TrainerPaymentSerializer, LeaveSerializer
)


# ============================================================
# AUTH
# ============================================================
class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        groups = list(user.groups.values_list('name', flat=True))
        return Response({
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "is_staff": user.is_staff,
            "is_superuser": user.is_superuser,
            "groups": groups,
        })


# ============================================================
# USERS
# ============================================================
class UserListCreateView(APIView):
    permission_classes = [IsAuthenticated, IsAdminUser]

    def get(self, request):
        qs = User.objects.all().order_by('id')
        search = request.GET.get('search', '')
        if search:
            qs = qs.filter(Q(username__icontains=search) | Q(email__icontains=search))
        page = int(request.GET.get('page', 1))
        page_size = int(request.GET.get('page_size', 10))
        total = qs.count()
        start = (page - 1) * page_size
        end = start + page_size
        return Response({
            "results": UserSerializer(qs[start:end], many=True).data,
            "total": total, "page": page, "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        })

    def post(self, request):
        serializer = CreateUserSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class UserDetailView(APIView):
    permission_classes = [IsAuthenticated, IsAdminUser]

    def _get_user(self, pk):
        try:
            return User.objects.get(pk=pk), None
        except User.DoesNotExist:
            return None, Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)

    def get(self, request, pk):
        user, err = self._get_user(pk)
        if err: return err
        return Response(UserSerializer(user).data)

    def put(self, request, pk):
        user, err = self._get_user(pk)
        if err: return err
        serializer = UserSerializer(user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(UserSerializer(user).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        user, err = self._get_user(pk)
        if err: return err
        user.delete()
        return Response({"message": "Deleted"}, status=status.HTTP_204_NO_CONTENT)


# ============================================================
# GROUPS
# ============================================================
class GroupListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAuthenticated, IsAdminUser]
    queryset = Group.objects.all()
    serializer_class = GroupSerializer


class GroupDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticated, IsAdminUser]
    queryset = Group.objects.all()
    serializer_class = GroupSerializer


# ============================================================
# ATTENDANCE
# ============================================================
# ============================================================
# ATTENDANCE
# ============================================================
# ============================================================
# ATTENDANCE STATUS HELPER
# ============================================================
def get_attendance_status(has_start, has_end, seconds):
    """
    Rules:
    - No login           → absent
    - Login but no logout → absent  
    - < 5 hours          → absent
    - 5h to < 9h         → half_day
    - >= 9h              → present
    """
    if not has_start:
        return "absent"
    if not has_end or seconds == 0:
        return "absent"       # login kiya lekin logout nahi kiya
    if seconds < 5 * 3600:
        return "absent"       # 5 ghante se kam
    if seconds < 9 * 3600:
        return "half_day"     # 5 se 9 ghante ke beech
    return "present"


# ============================================================
# ATTENDANCE
class AttendanceView(APIView):
    """Every user — sirf apna attendance dekhega aur mark karega"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # ✅ AUTO-LOGOUT CHECK — Page open hote hi chalega
        ist = pytz.timezone('Asia/Kolkata')

        last_log = Attendance.objects.filter(user=request.user).order_by("-created_at").first()

        if last_log and last_log.action == "IN":
            last_local = localtime(last_log.created_at)
            today_check = localdate()

            if last_local.date() < today_check:
                eod_naive = last_local.replace(
                    hour=23, minute=59, second=59, microsecond=0, tzinfo=None
                )
                eod_aware = ist.localize(eod_naive)

                auto_out = Attendance(user=request.user, action="OUT")
                auto_out.created_at = eod_aware
                auto_out.save()

        today = localdate()
        current_local_time = localtime()

        # ✅ Auto-logout ke BAAD fresh query
        today_qs = Attendance.objects.filter(
            user=request.user, created_at__date=today
        ).order_by("created_at")

        monthly_qs = Attendance.objects.filter(
            user=request.user,
            created_at__month=current_local_time.month,
            created_at__year=current_local_time.year,
        ).order_by("created_at")

        def fmt(seconds):
            h = int(seconds // 3600)
            m = int((seconds % 3600) // 60)
            return f"{h}h {m:02d}m"

        daily_data = {}
        total_month_seconds = 0
        in_time_per_day = {}

        for log in monthly_qs:
            local_created = localtime(log.created_at)
            date_key = str(local_created.date())

            if date_key not in daily_data:
                daily_data[date_key] = {
                    "date":          date_key,
                    "start":         None,
                    "end":           None,
                    "hours_seconds": 0,
                }

            if log.action == "IN":
                if not daily_data[date_key]["start"]:
                    daily_data[date_key]["start"] = local_created.strftime("%I:%M %p")
                in_time_per_day[date_key] = local_created

            elif log.action == "OUT":
                in_dt = in_time_per_day.get(date_key)
                if in_dt:
                    daily_data[date_key]["end"] = local_created.strftime("%I:%M %p")
                    worked = (local_created - in_dt).total_seconds()
                    if worked > 0:
                        daily_data[date_key]["hours_seconds"] += worked
                        total_month_seconds += worked
                    in_time_per_day[date_key] = None

        monthly_summary = []
        for d in daily_data.values():
            d["hours"] = fmt(d["hours_seconds"])
            d["status"] = get_attendance_status(
                has_start=bool(d["start"]),
                has_end=bool(d["end"]),
                seconds=d["hours_seconds"],
            )
            monthly_summary.append(d)

        today_working_seconds = 0
        today_in_time = None
        for log in today_qs:
            local_created = localtime(log.created_at)
            if log.action == "IN":
                today_in_time = local_created
            elif log.action == "OUT" and today_in_time:
                worked = (local_created - today_in_time).total_seconds()
                if worked > 0:
                    today_working_seconds += worked
                today_in_time = None

        today_entry = daily_data.get(str(today), {})
        today_status = get_attendance_status(
            has_start=bool(today_entry.get("start")),
            has_end=bool(today_entry.get("end")),
            seconds=today_entry.get("hours_seconds", 0),
        )

        first_day = today.replace(day=1)
        if today.month == 12:
            last_day = today.replace(year=today.year + 1, month=1, day=1) - dt_mod.timedelta(days=1)
        else:
            last_day = today.replace(month=today.month + 1, day=1) - dt_mod.timedelta(days=1)

        leaves = Leave.objects.filter(
            user=request.user,
            from_date__lte=last_day,
            to_date__gte=first_day,
        ).exclude(status='rejected')

        leave_map = {}
        for leave in leaves:
            curr = leave.from_date
            while curr <= leave.to_date:
                if curr.month == today.month:
                    leave_map[str(curr)] = {
                        'leave_type': leave.leave_type,
                        'status':     leave.status,
                        'duration':   leave.duration,
                    }
                curr += dt_mod.timedelta(days=1)

        oh_used = Leave.objects.filter(
            user=request.user,
            leave_type='OH',
            from_date__year=today.year,
        ).exclude(status='rejected').count()

        return Response({
            "user":                request.user.username,
            "today":               AttendanceSerializer(today_qs, many=True).data,
            "monthly_summary":     monthly_summary,
            "today_working_hours": fmt(today_working_seconds) if today_working_seconds else None,
            "today_status":        today_status,
            "total_month_hours":   fmt(total_month_seconds),
            "leave_map":           leave_map,
            "oh_used_this_year":   oh_used,
            "oh_limit":            5,
        })

    def post(self, request):
        action = request.data.get("action")
        if action not in ["IN", "OUT"]:
            return Response(
                {"error": "action must be IN or OUT"},
                status=status.HTTP_400_BAD_REQUEST
            )

        last_log = Attendance.objects.filter(user=request.user).order_by("-created_at").first()

        if action == "IN":
            if last_log and last_log.action == "IN":
                last_local = localtime(last_log.created_at)
                today_local = localtime()

                if last_local.date() < today_local.date():
                    ist = pytz.timezone('Asia/Kolkata')
                    eod_naive = last_local.replace(
                        hour=23, minute=59, second=59, microsecond=0, tzinfo=None
                    )
                    eod_aware = ist.localize(eod_naive)

                    auto_out = Attendance(user=request.user, action="OUT")
                    auto_out.created_at = eod_aware
                    auto_out.save()

                else:
                    return Response(
                        {"error": "IN is already marked for today. Please mark OUT first."},
                        status=status.HTTP_400_BAD_REQUEST
                    )

        elif action == "OUT":
            if not last_log or last_log.action != "IN":
                return Response(
                    {"error": "Please mark IN first, then mark OUT."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        attendance = Attendance(user=request.user, action=action)
        attendance.save()
        return Response(AttendanceSerializer(attendance).data, status=status.HTTP_201_CREATED)


class AdminAttendanceView(APIView):
    """Sirf Admin — kisi bhi user ka attendance filter karke dekh sakta hai"""
    permission_classes = [IsAuthenticated, IsAdminUser]

    def get(self, request):
        from collections import defaultdict
        from datetime import timedelta

        qs = Attendance.objects.all().order_by("-created_at")

        user_id = request.query_params.get("user_id")
        month = request.query_params.get("month")     # 2026-05
        date = request.query_params.get("date")       # 2026-05-12

        range_start = None
        range_end = None

        if user_id:
            qs = qs.filter(user_id=user_id)

        if month:
            year, m = map(int, month.split("-"))
            range_start = dt_mod.date(year, m, 1)

            if m == 12:
                range_end = dt_mod.date(year + 1, 1, 1) - dt_mod.timedelta(days=1)
            else:
                range_end = dt_mod.date(year, m + 1, 1) - dt_mod.timedelta(days=1)

            qs = qs.filter(created_at__year=year, created_at__month=m)

        if date:
            exact_date = dt_mod.datetime.strptime(date, "%Y-%m-%d").date()
            range_start = exact_date
            range_end = exact_date
            qs = qs.filter(created_at__date=exact_date)

        def fmt(seconds):
            h = int(seconds // 3600)
            m = int((seconds % 3600) // 60)
            return f"{h}h {m:02d}m"

        if not range_start or not range_end:
            today = localdate()
            range_start = today.replace(day=1)

            if today.month == 12:
                range_end = dt_mod.date(today.year + 1, 1, 1) - dt_mod.timedelta(days=1)
            else:
                range_end = dt_mod.date(today.year, today.month + 1, 1) - dt_mod.timedelta(days=1)

        users_qs = User.objects.all().order_by("id")
        if user_id:
            users_qs = users_qs.filter(id=user_id)

        leaves_qs = Leave.objects.exclude(status="rejected")
        if user_id:
            leaves_qs = leaves_qs.filter(user_id=user_id)

        leaves_qs = leaves_qs.filter(
            from_date__lte=range_end,
            to_date__gte=range_start,
        )

        user_daily = defaultdict(dict)
        total_seconds_per_user = defaultdict(int)

        all_dates = []
        current_date = range_start

        while current_date <= range_end:
            all_dates.append(current_date)
            current_date += timedelta(days=1)

        for user in users_qs:
            for day in all_dates:
                date_key = str(day)
                user_daily[user.id][date_key] = {
                    "date": date_key,
                    "start": None,
                    "end": None,
                    "hours_seconds": 0,
                    "hours": "-",
                    "status": "absent",
                    "is_leave": False,
                    "leave_type": "",
                    "leave_status": "",
                }

        last_in = {}

        for log in qs.order_by("created_at"):
            local_created = localtime(log.created_at)
            uid = log.user_id
            date_key = str(local_created.date())

            if uid not in user_daily or date_key not in user_daily[uid]:
                continue

            entry = user_daily[uid][date_key]

            if log.action == "IN":
                last_in[uid] = local_created

                if not entry["start"]:
                    entry["start"] = local_created.strftime("%I:%M %p")

            elif log.action == "OUT" and last_in.get(uid):
                entry["end"] = local_created.strftime("%I:%M %p")

                worked = (local_created - last_in[uid]).total_seconds()

                entry["hours_seconds"] += worked
                total_seconds_per_user[uid] += worked
                entry["hours"] = fmt(entry["hours_seconds"])

                last_in[uid] = None

        for leave in leaves_qs:
            current = max(leave.from_date, range_start)
            leave_end = min(leave.to_date, range_end)

            while current <= leave_end:
                date_key = str(current)

                if leave.user_id in user_daily and date_key in user_daily[leave.user_id]:
                    entry = user_daily[leave.user_id][date_key]

                    if not entry["start"]:
                        entry["is_leave"] = True
                        entry["leave_type"] = leave.leave_type
                        entry["leave_status"] = leave.status
                        entry["hours"] = "-"

                current += timedelta(days=1)

        today = localdate()

        # ✅ FINAL STATUS CALCULATION
        for uid, days in user_daily.items():
            for date_key, entry in days.items():
                entry_date = dt_mod.datetime.strptime(date_key, "%Y-%m-%d").date()

                if entry_date > today and not entry["is_leave"]:
                    entry["status"] = "future"
                elif entry["is_leave"]:
                    entry["status"] = "leave"
                else:
                    entry["status"] = get_attendance_status(
                        has_start=bool(entry["start"]),
                        has_end=bool(entry["end"]),
                        seconds=entry["hours_seconds"],
                    )

        all_users = list(User.objects.all().values("id", "username", "email"))

        return Response({
            "results": AttendanceSerializer(qs, many=True).data,
            "total_records": qs.count(),
            "all_users": all_users,
            "user_daily_summary": {
                str(uid): list(days.values())
                for uid, days in user_daily.items()
            },
            "total_hours_per_user": {
                str(uid): fmt(secs)
                for uid, secs in total_seconds_per_user.items()
            },
        })# ============================================================
# ENQUIRIES
# ============================================================
class EnquiryListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        is_admin = request.user.is_superuser 
        qs = Enquiry.objects.all().order_by("-created_at") if is_admin \
            else Enquiry.objects.filter(counsellor=request.user).order_by("-created_at")

        counselor      = request.GET.get("counselor")
        course         = request.GET.get("course")
        status_filter  = request.GET.get("status")
        source         = request.GET.get("source")
        training_mode  = request.GET.get("training_mode")
        branch         = request.GET.get("branch")
        city           = request.GET.get("city")
        mobile         = request.GET.get("mobile")
        created_start  = request.GET.get("created_start")
        created_end    = request.GET.get("created_end")
        followup_start = request.GET.get("followup_start")
        followup_end   = request.GET.get("followup_end")

        if counselor:     qs = qs.filter(counsellor__username=counselor)
        if course:        qs = qs.filter(course__icontains=course)
        if status_filter:
            statuses = [item.strip() for item in status_filter.split(",") if item.strip()]
            qs = qs.filter(status__in=statuses) if len(statuses) > 1 else qs.filter(status=statuses[0])
        else:
            qs = qs.exclude(status__in=["Spam", "Duplicate"])
        if source:        qs = qs.filter(source=source)
        if training_mode: qs = qs.filter(training_mode=training_mode)
        if branch:        qs = qs.filter(branch=branch)
        if city:          qs = qs.filter(city__icontains=city)
        if mobile:        qs = qs.filter(mobile__icontains=mobile)
        if created_start and created_end:
            qs = qs.filter(created_at__date__range=[created_start, created_end])
        if followup_start and followup_end:
            qs = qs.filter(next_followup__range=[followup_start, followup_end])

        page = int(request.GET.get("page", 1))
        page_size = int(request.GET.get("page_size", 10))
        total = qs.count()
        start = (page - 1) * page_size
        end = start + page_size

        counselors = list(User.objects.all().values_list("username", flat=True)) if is_admin else [request.user.username]

        return Response({
            "results": EnquirySerializer(qs[start:end], many=True).data,
            "total": total, "page": page, "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
            "counselors": counselors,
            "courses": list(Enquiry.objects.exclude(course="").values_list("course", flat=True).distinct()),
            "cities":  list(Enquiry.objects.exclude(city="").values_list("city", flat=True).distinct()),
        })

    def post(self, request):
        existing = find_duplicate_by_mobile(Enquiry, request.data.get("mobile"))
        if existing:
            return duplicate_mobile_response(existing, "enquiry")
        serializer = EnquirySerializer(data=request.data)
        if serializer.is_valid():
            enquiry = serializer.save(counsellor=request.user)
            comment_text = request.data.get("comment")
            if comment_text:
                EnquiryComment.objects.create(enquiry=enquiry, counsellor=request.user, comment=comment_text)
            return Response(EnquirySerializer(enquiry).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class EnquiryDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_enquiry(self, request, pk):
        try:
            enquiry = Enquiry.objects.get(pk=pk)
        except Enquiry.DoesNotExist:
            return None, Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)
        is_admin = request.user.is_superuser 
        if not is_admin and enquiry.counsellor != request.user:
            return None, Response({"error": "Permission denied"}, status=status.HTTP_403_FORBIDDEN)
        return enquiry, None

    def get(self, request, pk):
        enquiry, err = self._get_enquiry(request, pk)
        if err: return err
        return Response({"enquiry": EnquirySerializer(enquiry).data, "counsellors": UserSerializer(User.objects.all(), many=True).data})

    def put(self, request, pk):
        enquiry, err = self._get_enquiry(request, pk)
        if err: return err
        new_mobile = request.data.get("mobile")
        if new_mobile:
            existing = find_duplicate_by_mobile(Enquiry, new_mobile, exclude_id=enquiry.id)
            if existing:
                return duplicate_mobile_response(existing, "enquiry")
        serializer = EnquirySerializer(enquiry, data=request.data, partial=True)
        if serializer.is_valid():
            enquiry = serializer.save()
            new_comment = request.data.get("new_comment")
            if new_comment:
                EnquiryComment.objects.create(enquiry=enquiry, counsellor=request.user, comment=new_comment)
            return Response(EnquirySerializer(enquiry).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class EnquiryCommentCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            enquiry = Enquiry.objects.get(pk=pk)
        except Enquiry.DoesNotExist:
            return Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)
        comment = EnquiryComment.objects.create(
            enquiry=enquiry, counsellor=request.user, comment=request.data.get("comment", "")
        )
        return Response(EnquiryCommentSerializer(comment).data, status=status.HTTP_201_CREATED)


class PublicEnquiryCreateView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        existing = find_duplicate_by_mobile(Enquiry, request.data.get("mobile"))
        if existing:
            return duplicate_mobile_response(existing, "enquiry")
        data = request.data.copy()
        data["source"] = "QR Code"
        serializer = EnquirySerializer(data=data)
        if serializer.is_valid():
            serializer.save()
            return Response({"message": "Enquiry submitted successfully."}, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class EnquiryBulkStatusView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ids = request.data.get("ids") or []
        new_status = request.data.get("status")
        if new_status not in ("Spam", "Duplicate"):
            return Response({"error": "Status must be Spam or Duplicate."}, status=status.HTTP_400_BAD_REQUEST)
        if not ids:
            return Response({"error": "Select at least one enquiry."}, status=status.HTTP_400_BAD_REQUEST)

        qs = Enquiry.objects.filter(id__in=ids)
        if not request.user.is_superuser:
            qs = qs.filter(counsellor=request.user)
        updated = qs.update(status=new_status)
        return Response({"message": f"{updated} enquiry marked as {new_status}.", "updated": updated})


# ============================================================
# CALL LOG — updated with fixes
# ============================================================
class CallLogListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        calls = CallLog.objects.all().order_by("-call_date", "-call_time")
        return Response(CallLogSerializer(calls, many=True).data)

    def post(self, request):
        serializer = CallLogSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ============================================================
# STUDENTS
# ============================================================
# ============================================================
# enquiries/views.py mein StudentListCreateView ko
# is complete class se REPLACE karo
# ============================================================

class StudentListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = Student.objects.all().order_by("-created_at")

        # --- existing filters ---
        mobile = request.GET.get("mobile")
        if mobile:
            qs = qs.filter(mobile__icontains=mobile)

        search = request.GET.get("search")
        if search:
            qs = qs.filter(
                Q(name__icontains=search) |
                Q(mobile__icontains=search) |
                Q(student_id__icontains=search)
            )

        # --- NEW: joining month/year filter (InvoiceList ke liye) ---
        joining_year = request.GET.get("joining_year")
        joining_month = request.GET.get("joining_month")
        if joining_year:
            qs = qs.filter(joining_date__year=int(joining_year))
        if joining_month:
            qs = qs.filter(joining_date__month=int(joining_month))

        # --- course / branch / training_mode filter ---
        course = request.GET.get("course")
        if course:
            qs = qs.filter(course__icontains=course)

        branch = request.GET.get("branch")
        if branch:
            qs = qs.filter(branch=branch)

        training_mode = request.GET.get("training_mode")
        if training_mode:
            qs = qs.filter(training_mode=training_mode)

        page      = int(request.GET.get("page", 1))
        page_size = int(request.GET.get("page_size", 10))

        total = qs.count()
        start = (page - 1) * page_size
        end   = start + page_size

        return Response({
            "results":     StudentSerializer(qs[start:end], many=True).data,
            "total":       total,
            "page":        page,
            "page_size":   page_size,
            "total_pages": (total + page_size - 1) // page_size,
        })

    def post(self, request):
        print("🔥 STUDENT POST HIT")

        existing = find_duplicate_by_mobile(Student, request.data.get("mobile"))
        if existing:
            return duplicate_mobile_response(existing, "student")

        serializer = StudentSerializer(data=request.data)

        if not serializer.is_valid():
            print("❌ ERROR 👉", serializer.errors)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        # Create Student
        student = serializer.save()

        # Paid Fee
        paid_fee = Decimal(str(request.data.get("paid_fee_input", 0) or 0))

        if paid_fee > 0:
            StudentPayment.objects.create(
                student=student,
                amount=paid_fee,
                payment_mode=request.data.get("payment_mode", "Cash")
            )

        # Installments
        payment_plan       = request.data.get("payment_plan", "full")
        installments_data  = request.data.get("installments_input", [])

        # First installment (already paid)
        if payment_plan != "full" and paid_fee > 0:
            StudentInstallment.objects.create(
                student=student,
                installment_number=1,
                amount=paid_fee,
                due_date=student.joining_date,
                paid_date=student.joining_date,
                status="paid",
            )

        # Remaining installments
        for inst in installments_data:
            try:
                StudentInstallment.objects.create(
                    student=student,
                    installment_number=inst.get("installment_number"),
                    amount=Decimal(str(inst.get("amount", 0))),
                    due_date=inst.get("due_date"),
                    status="pending",
                )
            except Exception as e:
                print("❌ Installment Error 👉", e)

        # Trainer assign
        trainer_id = request.data.get("trainer")
        if trainer_id:
            try:
                trainer = Trainer.objects.get(pk=trainer_id)
                StudentTrainerAssignment.objects.create(
                    student=student,
                    trainer=trainer,
                    topic=student.course,
                    start_date=student.joining_date,
                    payment_amount=Decimal("0.00"),
                    payment_status="pending"
                )
            except Trainer.DoesNotExist:
                print("❌ Trainer not found")

        return Response(
            StudentSerializer(student).data,
            status=status.HTTP_201_CREATED
        )
class StudentDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_student(self, pk):
        try:
            return Student.objects.get(pk=pk), None
        except Student.DoesNotExist:
            return None, Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)

    def get(self, request, pk):
        student, err = self._get_student(pk)
        if err: return err
        return Response(StudentSerializer(student).data)

    def put(self, request, pk):
        student, err = self._get_student(pk)
        if err: return err
        new_mobile = request.data.get("mobile")
        if new_mobile:
            existing = find_duplicate_by_mobile(Student, new_mobile, exclude_id=student.id)
            if existing:
                return duplicate_mobile_response(existing, "student")
        serializer = StudentSerializer(student, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(StudentSerializer(student).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class StudentPaymentCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            student = Student.objects.get(pk=pk)
        except Student.DoesNotExist:
            return Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)
        pay_amount = Decimal(str(request.data.get("amount", 0) or 0))
        if pay_amount <= 0:
            return Response({"error": "Invalid amount"}, status=status.HTTP_400_BAD_REQUEST)
        if pay_amount > student.pending_fee:
            return Response({"error": "Amount exceeds pending fee"}, status=status.HTTP_400_BAD_REQUEST)
        payment = StudentPayment.objects.create(student=student, amount=pay_amount, payment_mode=request.data.get("payment_mode", "Cash"))
        return Response(StudentPaymentSerializer(payment).data, status=status.HTTP_201_CREATED)


# ============================================================
# STUDENT PAYMENT EDIT / DELETE
# (Galti se galat amount/mode fill ho gaya to isse correct karo)
# urls.py mein add karo:
#   path('api/payments/<int:pk>/', StudentPaymentUpdateView.as_view()),
# ============================================================
class StudentPaymentUpdateView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_payment(self, pk):
        try:
            return StudentPayment.objects.get(pk=pk), None
        except StudentPayment.DoesNotExist:
            return None, Response({"error": "Payment not found"}, status=status.HTTP_404_NOT_FOUND)

    def patch(self, request, pk):
        payment, err = self._get_payment(pk)
        if err:
            return err

        amount = request.data.get("amount")
        payment_mode = request.data.get("payment_mode")

        if amount is not None:
            try:
                amount = Decimal(str(amount))
            except Exception:
                return Response({"error": "Invalid amount"}, status=status.HTTP_400_BAD_REQUEST)
            if amount <= 0:
                return Response({"error": "Amount must be greater than 0"}, status=status.HTTP_400_BAD_REQUEST)

            # Naya amount, purane amount ko replace karke pending fee se zyada na ho jaye — check karo
            student = payment.student
            other_paid = student.paid_fee - payment.amount
            if (other_paid + amount) > student.total_fee:
                return Response(
                    {"error": f"Amount exceeds total fee. Max allowed: ₹{student.total_fee - other_paid}"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            payment.amount = amount

        if payment_mode:
            payment.payment_mode = payment_mode

        payment.save()
        return Response(StudentPaymentSerializer(payment).data)

    def delete(self, request, pk):
        payment, err = self._get_payment(pk)
        if err:
            return err
        payment.delete()
        return Response({"message": "Payment deleted successfully"}, status=status.HTTP_204_NO_CONTENT)


# ============================================================
# TRAINERS
# ============================================================
class TrainerListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = Trainer.objects.all().order_by("-id")
        search = request.GET.get("search", "")
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(mobile__icontains=search) | Q(email__icontains=search))
        page = int(request.GET.get("page", 1))
        page_size = int(request.GET.get("page_size", 10))
        total = qs.count()
        start = (page - 1) * page_size
        end = start + page_size
        return Response({
            "results": TrainerSerializer(qs[start:end], many=True).data,
            "total": total, "page": page, "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        })

    def post(self, request):
        if not (request.user.is_superuser or request.user.is_staff):
            return Response({"error": "Permission denied"}, status=status.HTTP_403_FORBIDDEN)
        existing = find_duplicate_by_mobile(Trainer, request.data.get("mobile"))
        if existing:
            return duplicate_mobile_response(existing, "trainer")
        serializer = TrainerSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class TrainerDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_trainer(self, pk):
        try:
            return Trainer.objects.get(pk=pk), None
        except Trainer.DoesNotExist:
            return None, Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)

    def get(self, request, pk):
        trainer, err = self._get_trainer(pk)
        if err: return err
        return Response(TrainerSerializer(trainer).data)

    def put(self, request, pk):
        trainer, err = self._get_trainer(pk)
        if err: return err
        if not (request.user.is_superuser or request.user.is_staff):
            return Response({"error": "Permission denied"}, status=status.HTTP_403_FORBIDDEN)
        new_mobile = request.data.get("mobile")
        if new_mobile:
            existing = find_duplicate_by_mobile(Trainer, new_mobile, exclude_id=trainer.id)
            if existing:
                return duplicate_mobile_response(existing, "trainer")
        serializer = TrainerSerializer(trainer, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        trainer, err = self._get_trainer(pk)
        if err: return err
        if not (request.user.is_superuser or request.user.is_staff):
            return Response({"error": "Permission denied"}, status=status.HTTP_403_FORBIDDEN)
        trainer.delete()
        return Response({"message": "Deleted successfully"}, status=status.HTTP_204_NO_CONTENT)


# ============================================================
# LEAVE
# ============================================================
# PASTE THIS IN views.py — Replace / update LeaveApplyView
# AND add LeaveBalanceView at the bottom
# ============================================================
 
# Add these to your MANDATORY_DATES constant (top of file or in the class)
MANDATORY_HOLIDAY_DATES_2026 = [
    '2026-01-26',  # Republic Day
    '2026-05-01',  # Labour Day
    '2026-08-15',  # Independence Day
    '2026-10-02',  # Gandhi Jayanti
    '2026-11-01',  # Karnataka Rajyotsava
]
 
# Add 'WEEKOFF' and 'MH' to Leave model choices in models.py:
# LEAVE_TYPE_CHOICES = [
#     ('CL', 'Casual Leave'),
#     ('SL', 'Sick Leave'),
#     ('EL', 'Earned Leave'),
#     ('OH', 'Optional Holiday'),
#     ('MH', 'Mandatory Holiday'),      ← ADD
#     ('WEEKOFF', 'Week Off'),          ← ADD
# ]
 
 
# ─────────────────────────────────────────────────────────────
# UPDATED LeaveApplyView
# ─────────────────────────────────────────────────────────────
class LeaveApplyView(APIView):
    permission_classes = [IsAuthenticated]
 
    def get(self, request):
        is_admin  = request.user.is_superuser or request.user.is_staff
        show_all  = request.GET.get('all') == 'true'
        if is_admin and show_all:
            leaves = Leave.objects.all().order_by('-created_at')
        else:
            leaves = Leave.objects.filter(user=request.user).order_by('-created_at')
        return Response(LeaveSerializer(leaves, many=True).data)
 
    def post(self, request):
        serializer = LeaveSerializer(data=request.data)
        if not serializer.is_valid():
            print("LEAVE SERIALIZER ERRORS:", serializer.errors)  # DEBUG
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
 
        leave_type = serializer.validated_data.get('leave_type')
        from_date  = serializer.validated_data.get('from_date')
        year       = from_date.year
        month      = from_date.month
 
        # ── 1. WEEK OFF — No limits, allow freely ──────────────────────────
        if leave_type == 'WEEKOFF':
            leave = serializer.save(user=request.user)
            return Response(LeaveSerializer(leave).data, status=status.HTTP_201_CREATED)
 
        # ── 2. MANDATORY HOLIDAY — Only allowed on fixed dates ─────────────
        if leave_type == 'MH':
            MANDATORY = [
                '2026-01-26', '2026-05-01', '2026-08-15',
                '2026-10-02', '2026-11-01',
            ]
            if str(from_date) not in MANDATORY:
                return Response(
                    {"error": f"'{from_date}' is not a Mandatory Holiday date. "
                              f"Mandatory holidays are fixed company dates."},
                    status=status.HTTP_400_BAD_REQUEST
                )
            leave = serializer.save(user=request.user)
            return Response(LeaveSerializer(leave).data, status=status.HTTP_201_CREATED)
 
        # ── 3. OPTIONAL HOLIDAY — Max 5 per year (HARD block, no auto-convert) ──
        if leave_type == 'OH':
            oh_count = Leave.objects.filter(
                user=request.user,
                leave_type='OH',
                from_date__year=year,
            ).exclude(status='rejected').count()
 
            if oh_count >= 5:
                return Response(
                    {"error": "Your Optional Holiday limit (5/year) is over. "
                              "You cannot apply more Optional Holidays this year."},
                    status=status.HTTP_400_BAD_REQUEST
                )
 
            leave = serializer.save(user=request.user)
            return Response(LeaveSerializer(leave).data, status=status.HTTP_201_CREATED)
 
        # ── 4. CASUAL LEAVE — Max 1 per month ──────────────────────────────
        if leave_type == 'CL':
            cl_this_month = Leave.objects.filter(
                user=request.user,
                leave_type='CL',
                from_date__year=year,
                from_date__month=month,
            ).exclude(status='rejected').count()
 
            if cl_this_month >= 1:
                return Response(
                    {"error": f"You have already taken your Casual Leave for this month "
                              f"(limit: 1/month). Please choose another leave type."},
                    status=status.HTTP_400_BAD_REQUEST
                )
 
            leave = serializer.save(user=request.user)
            return Response(LeaveSerializer(leave).data, status=status.HTTP_201_CREATED)
 
        # ── 5. SL / EL — No special monthly limit ──────────────────────────
        leave = serializer.save(user=request.user)
        return Response(LeaveSerializer(leave).data, status=status.HTTP_201_CREATED)
 
 
# ─────────────────────────────────────────────────────────────
# NEW: LeaveBalanceView  (Admin can see all users' balances)
# URL: path('api/leaves/balance/', LeaveBalanceView.as_view()),
# ─────────────────────────────────────────────────────────────
class LeaveBalanceView(APIView):
    """
    Returns leave balance for all active users (Admin only).
    
    Response format:
    [
      {
        "user": { "id": 1, "username": "ravi", "email": "ravi@x.com" },
        "balances": {
          "OH":      { "year": 2, "month": 0 },
          "CL":      { "year": 3, "month": 1, "monthly_breakdown": {"1":1,"2":0,...} },
          "SL":      { "year": 1, "month": 0 },
          "EL":      { "year": 0, "month": 0 },
          "MH":      { "year": 2, "month": 0 },
          "WEEKOFF": { "year": 5, "month": 1 }
        }
      },
      ...
    ]
    """
    permission_classes = [IsAuthenticated]
 
    def get(self, request):
        year      = int(request.GET.get('year', localdate().year))
        cur_month = localdate().month
 
        LEAVE_TYPES = ['OH', 'CL',  'MH', 'WEEKOFF']
        result = []

        users_qs = User.objects.filter(is_active=True).order_by('username')
        if not (request.user.is_staff or request.user.is_superuser):
            users_qs = users_qs.filter(id=request.user.id)

        for user in users_qs:
            balances = {}
            for lt in LEAVE_TYPES:
                year_qs  = Leave.objects.filter(
                    user=user, leave_type=lt, from_date__year=year
                ).exclude(status='rejected')
 
                month_qs = year_qs.filter(from_date__month=cur_month)
 
                # CL — monthly breakdown (all 12 months)
                monthly_breakdown = None
                if lt == 'CL':
                    monthly_breakdown = {
                        str(m): year_qs.filter(from_date__month=m).count()
                        for m in range(1, 13)
                    }
 
                balances[lt] = {
                    'year':              year_qs.count(),
                    'month':             month_qs.count(),
                    'monthly_breakdown': monthly_breakdown,
                }
 
            result.append({
                'user': {
                    'id':       user.id,
                    'username': user.username,
                    'email':    user.email,
                },
                'balances': balances,
            })
 
        return Response(result)

class LeaveActionView(APIView):
    permission_classes = [IsAuthenticated, IsAdminUser]

    def put(self, request, pk):   return self._handle(request, pk)
    def patch(self, request, pk): return self._handle(request, pk)

    def _handle(self, request, pk):
        try:
            leave = Leave.objects.get(pk=pk)
        except Leave.DoesNotExist:
            return Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)
        action = request.data.get('status')
        if action not in ['approved', 'rejected']:
            return Response({"error": "status must be 'approved' or 'rejected'"}, status=status.HTTP_400_BAD_REQUEST)
        leave.status = action
        leave.admin_remark = request.data.get('admin_remark', '')
        leave.save()
        return Response(LeaveSerializer(leave).data)


# ============================================================
# STUDENT COURSE COMPLETION
# ============================================================
class StudentCourseCompleteView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        try:
            student = Student.objects.get(pk=pk)
        except Student.DoesNotExist:
            return Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)
        student.course_status = "completed"
        student.save()
        return Response({"message": "Course marked as completed", "course_status": student.course_status}, status=status.HTTP_200_OK)


# ============================================================
# TRAINER ASSIGNMENT PAYMENTS
# ============================================================
class TrainerAssignmentPaymentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            assignment = StudentTrainerAssignment.objects.get(pk=pk)
        except StudentTrainerAssignment.DoesNotExist:
            return Response({"error": "Assignment not found"}, status=status.HTTP_404_NOT_FOUND)
        amount = Decimal(str(request.data.get("amount", 0) or 0))
        payment_method = request.data.get("payment_method", "Cash")
        if amount <= 0:
            return Response({"error": "Invalid amount"}, status=status.HTTP_400_BAD_REQUEST)
        TrainerPayment.objects.create(assignment=assignment, amount=amount, payment_method=payment_method)
        assignment.paid_amount += amount
        assignment.payment_method = payment_method
        assignment.paid_at = now()
        if assignment.payment_amount <= 0:
            assignment.payment_amount = amount
        assignment.payment_status = "completed" if assignment.paid_amount >= assignment.payment_amount else "pending"
        assignment.save()
        return Response({"message": "Trainer payment saved successfully", "payment_status": assignment.payment_status, "paid_amount": assignment.paid_amount}, status=status.HTTP_201_CREATED)


class TrainerAssignmentUpdateView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        try:
            assignment = StudentTrainerAssignment.objects.get(pk=pk)
        except StudentTrainerAssignment.DoesNotExist:
            return Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)
        end_date = request.data.get('end_date')
        if end_date:
            assignment.end_date = end_date
            assignment.save()
        return Response(StudentTrainerAssignmentSerializer(assignment).data)


class AssignTrainerView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            student = Student.objects.get(pk=pk)
        except Student.DoesNotExist:
            return Response({"error": "Student not found"}, status=status.HTTP_404_NOT_FOUND)
        trainer_id     = request.data.get("trainer")
        topic          = request.data.get("topic", student.course)
        payment_amount = Decimal(str(request.data.get("payment_amount", 0) or 0))
        end_date       = request.data.get("end_date") or None
        if not trainer_id:
            return Response({"error": "trainer is required"}, status=status.HTTP_400_BAD_REQUEST)
        try:
            trainer = Trainer.objects.get(pk=trainer_id)
        except Trainer.DoesNotExist:
            return Response({"error": "Trainer not found"}, status=status.HTTP_404_NOT_FOUND)
        assignment = StudentTrainerAssignment.objects.create(
            student=student, trainer=trainer, topic=topic,
            start_date=student.joining_date, end_date=end_date,
            payment_amount=payment_amount, payment_status="pending"
        )
        return Response(StudentTrainerAssignmentSerializer(assignment).data, status=status.HTTP_201_CREATED)


# ============================================================
# DASHBOARD ALERTS
# ============================================================
class DashboardAlertsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        today = localdate()

        followups = Enquiry.objects.filter(next_followup=today).order_by('name')

        fee_due = []
        for student in Student.objects.filter(active=True):
            if student.pending_fee > 0:
                fee_due.append({
                    "id":          student.id,
                    "student_id":  student.student_id,
                    "name":        student.name,
                    "mobile":      student.mobile,
                    "course":      student.course,
                    "total_fee":   str(student.total_fee),
                    "paid_fee":    str(student.paid_fee),
                    "pending_fee": str(student.pending_fee),
                })

        return Response({
            "followups":        EnquirySerializer(followups, many=True).data,
            "fee_due_students": fee_due,
            "followup_count":   followups.count(),
            "fee_due_count":    len(fee_due),
        })


# ============================================================
# WHATSAPP SEND
# ============================================================
class WhatsAppSendView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        phone    = request.data.get("phone", "")
        name     = request.data.get("name", "")
        msg_type = request.data.get("type")
        extra    = request.data.get("extra", {})

        if not phone or not msg_type:
            return Response({"error": "Phone and type are required."}, status=status.HTTP_400_BAD_REQUEST)

        phone_clean = ''.join(filter(str.isdigit, phone))
        if len(phone_clean) == 10:
            phone_clean = "91" + phone_clean

        if msg_type == "followup":
            message = (
                f"Hello {name}!\n\n"
                f"Your follow-up with Fast Learning Technologies is scheduled for today.\n"
                f"Please contact us at your convenience.\n\n"
                f"— Fast Learning Technologies Team"
            )
        elif msg_type == "fee_due":
            pending = extra.get("pending_fee", "")
            course  = extra.get("course", "")
            message = (
                f"Hello {name}!\n\n"
                f"Fee reminder for your {course} course:\n"
                f"Pending Amount: Rs. {pending}\n\n"
                f"Please pay the pending fee at the earliest.\n\n"
                f"— Fast Learning Technologies Team"
            )
        else:
            return Response({"error": "Type must be followup or fee_due."}, status=status.HTTP_400_BAD_REQUEST)

        phone_number_id = os.environ.get("WHATSAPP_PHONE_NUMBER_ID", "")
        access_token    = os.environ.get("WHATSAPP_ACCESS_TOKEN", "")

        if not phone_number_id or not access_token:
            return Response(
                {"error": "WhatsApp credentials missing. Set WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN in .env."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        url     = f"https://graph.facebook.com/v18.0/{phone_number_id}/messages"
        headers = {"Authorization": f"Bearer {access_token}", "Content-Type": "application/json"}
        payload = {
            "messaging_product": "whatsapp",
            "to":   phone_clean,
            "type": "text",
            "text": {"body": message},
        }

        try:
            resp      = http_requests.post(url, json=payload, headers=headers, timeout=10)
            resp_data = resp.json()
            if resp.status_code == 200:
                return Response({"message": "WhatsApp message bhej diya gaya!", "wa_response": resp_data})
            else:
                return Response({"error": "WhatsApp API error", "details": resp_data}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({"error": f"Network error: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ============================================================
# MYOPERATOR WEBHOOK — FIXED: missed call detection, caller_name capture, timezone
# ============================================================
class MyOperatorWebhookView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        import json
        import logging
        logger = logging.getLogger(__name__)

        raw = request.data.get("myoperator") or request.POST.get("myoperator")
        if raw:
            try:
                data = json.loads(raw) if isinstance(raw, str) else raw
            except Exception:
                data = request.data
        else:
            data = request.data

        logger.info(f"MyOperator webhook received: {data}")

        caller_number   = data.get("clid_raw") or data.get("clid") or data.get("caller_number", "")
        receiver_number = data.get("rdnis") or data.get("receiver_number", "")
        caller_name     = data.get("clid_name") or data.get("caller_name") or ""

        # Lookup from Enquiry/Student if name missing
        if not caller_name and caller_number:
            clean_number = ''.join(filter(str.isdigit, caller_number))[-10:]
            enquiry = Enquiry.objects.filter(mobile__icontains=clean_number).first()
            if enquiry and enquiry.name:
                caller_name = enquiry.name
            else:
                student = Student.objects.filter(mobile__icontains=clean_number).first()
                if student and student.name:
                    caller_name = student.name

        # Call type detection
        event    = data.get("event")
        duration = int(data.get("duration", 0) or 0)
        if str(event) == "1":
            call_type = "missed" if duration == 0 else "incoming"
        elif str(event) == "2":
            call_type = "outgoing"
        elif str(event) == "3":
            call_type = "missed"
        else:
            call_type = data.get("call_type", "unknown")

        start_time_str = data.get("created") or data.get("start_time", "")
        recording_url  = data.get("recording_url", "")

        if not caller_number:
            return Response({"error": "caller_number required"}, status=status.HTTP_400_BAD_REQUEST)

        # ✅ FIXED: MyOperator already IST bhejta hai — koi UTC conversion nahi
        if start_time_str:
            try:
                dt = parse_datetime(start_time_str)
                if dt is None:
                    dt = datetime.datetime.strptime(start_time_str, "%Y-%m-%d %H:%M:%S")
                # Agar timezone info hai to IST mein convert karo
                if not is_naive(dt):
                    ist = pytz.timezone('Asia/Kolkata')
                    dt  = dt.astimezone(ist)
                # Naive hai to directly use karo — MyOperator ne IST diya hai
                call_date = dt.date()
                call_time = dt.time()
            except Exception as e:
                logger.error(f"Time parse error: {e}")
                call_date = localdate()
                call_time = localtime().time()
        else:
            call_date = localdate()
            call_time = localtime().time()

        call_log = CallLog.objects.create(
            phone_id        = data.get("company_id", receiver_number or ""),
            caller_number   = caller_number,
            caller_name     = caller_name,
            call_date       = call_date,
            call_time       = call_time,
            receiver_number = receiver_number,
            call_type       = call_type,
            duration        = duration,
            recording_url   = recording_url or None,
        )

        return Response({"message": "Call log saved", "id": call_log.id}, status=status.HTTP_201_CREATED)

# ============================================================
# FEE RECEIPT PDF
# ============================================================
class FeeReceiptPDFView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        try:
            student = Student.objects.get(pk=pk)
        except Student.DoesNotExist:
            return Response({"error": "Student not found"}, status=status.HTTP_404_NOT_FOUND)

        buffer = io.BytesIO()
        p = canvas.Canvas(buffer, pagesize=A4)
        width, height = A4

        # Amount in Words
        def amount_words(n):
            ones = ["","One","Two","Three","Four","Five","Six","Seven",
                    "Eight","Nine","Ten","Eleven","Twelve","Thirteen",
                    "Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"]
            tens = ["","","Twenty","Thirty","Forty","Fifty",
                    "Sixty","Seventy","Eighty","Ninety"]
            n = int(n)
            if n == 0: return "Zero"
            if n < 20: return ones[n]
            if n < 100: return tens[n//10] + (" " + ones[n%10] if n%10 else "")
            if n < 1000: return ones[n//100] + " Hundred" + (" " + amount_words(n%100) if n%100 else "")
            if n < 100000: return amount_words(n//1000) + " Thousand" + (" " + amount_words(n%1000) if n%1000 else "")
            return amount_words(n//100000) + " Lakh" + (" " + amount_words(n%100000) if n%100000 else "")

        last_payment = student.payments.order_by("-created_at").first()
        last_paid    = float(last_payment.amount) if last_payment else 0

        # Header
        p.setFillColor(colors.HexColor("#4f5d75"))
        p.rect(0, height - 80, width, 80, fill=1, stroke=0)

        p.setFillColor(colors.white)
        p.setFont("Helvetica-Bold", 20)
        p.drawCentredString(width / 2, height - 38, "FAST LEARNING TECHNOLOGIES")
        p.setFont("Helvetica", 10)
        p.drawCentredString(width / 2, height - 52,
            "2JRC+443, Rajendra Infotech Rd, Manayata Tech Park, Nagavara, Bengaluru, Karnataka 560045")
        p.drawCentredString(width / 2, height - 64, "Mob: +91 9663550666  |  fastlearningtechnologies.com")

        # Fee Receipt Title
        p.setFillColor(colors.HexColor("#4f5d75"))
        p.roundRect(width/2 - 55, height - 100, 110, 22, 4, fill=1, stroke=0)
        p.setFillColor(colors.white)
        p.setFont("Helvetica-Bold", 11)
        p.drawCentredString(width / 2, height - 93, "FEE RECEIPT")

        # Receipt Meta
        receipt_no = f"LMT-{student.student_id}-{localdate().strftime('%Y%m%d')}"
        pay_date   = (localtime(last_payment.created_at).strftime("%d %b %Y")
                      if last_payment else localdate().strftime("%d %b %Y"))
        pay_mode   = last_payment.payment_mode if last_payment else "Cash"

        p.setFillColor(colors.black)
        p.setFont("Helvetica", 10)
        p.drawString(50, height - 120, f"Receipt No : {receipt_no}")
        p.drawRightString(width - 50, height - 120, f"Date : {pay_date}")

        # Divider
        p.setStrokeColor(colors.HexColor("#4f5d75"))
        p.setLineWidth(1.5)
        p.line(50, height - 128, width - 50, height - 128)

        # Student Information
        p.setFont("Helvetica-Bold", 11)
        p.setFillColor(colors.HexColor("#4f5d75"))
        p.drawString(50, height - 148, "Student Information")

        info_rows = [
            ("Student Name",  student.name or "-"),
            ("Student ID",    student.student_id or "-"),
            ("Mobile",        student.mobile or "-"),
            ("Email",         student.email or "-"),
            ("Course",        student.course or "-"),
            ("Branch",        student.branch or "-"),
            ("Joining Date",  student.joining_date.strftime("%d %b %Y") if student.joining_date else "-"),
        ]
        y = height - 168
        for label, value in info_rows:
            p.setFont("Helvetica-Bold", 10)
            p.setFillColor(colors.black)
            p.drawString(60, y, f"{label}:")
            p.setFont("Helvetica", 10)
            p.drawString(200, y, str(value))
            y -= 20

        # Fee Summary Table
        y -= 10
        p.setFont("Helvetica-Bold", 11)
        p.setFillColor(colors.HexColor("#4f5d75"))
        p.drawString(50, y, "Fee Summary")
        y -= 15

        table_data = [
            ["Description",    "Amount (Rs.)"],
            ["Total Course Fee", f"Rs. {student.total_fee}"],
            ["Amount Paid",     f"Rs. {student.paid_fee}"],
            ["Balance Due",     f"Rs. {student.pending_fee}"],
        ]

        t = Table(table_data, colWidths=[320, 150])
        t.setStyle(TableStyle([
            ("BACKGROUND",      (0, 0), (-1, 0), colors.HexColor("#4f5d75")),
            ("TEXTCOLOR",       (0, 0), (-1, 0), colors.white),
            ("FONTNAME",        (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE",        (0, 0), (-1, -1), 10),
            ("ALIGN",           (1, 0), (1, -1), "RIGHT"),
            ("ROWBACKGROUNDS",  (0, 1), (-1, -1), [colors.whitesmoke, colors.white]),
            ("GRID",            (0, 0), (-1, -1), 0.5, colors.grey),
            ("LEFTPADDING",     (0, 0), (-1, -1), 10),
            ("RIGHTPADDING",    (0, 0), (-1, -1), 10),
            ("TOPPADDING",      (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING",   (0, 0), (-1, -1), 6),
            ("TEXTCOLOR",       (0, 3), (-1, 3),
             colors.red if student.pending_fee > 0 else colors.green),
        ]))
        t.wrapOn(p, width, height)
        table_h = len(table_data) * 26
        t.drawOn(p, 50, y - table_h)
        y -= table_h + 15

        # Amount in Words
        p.setFont("Helvetica-Bold", 9)
        p.setFillColor(colors.HexColor("#333333"))
        p.drawString(50, y, f"Amount Paid in Words:  {amount_words(last_paid)} Rupees Only")
        y -= 25

        # Payment History
        payments = student.payments.all().order_by("created_at")
        if payments.exists():
            p.setFont("Helvetica-Bold", 11)
            p.setFillColor(colors.HexColor("#4f5d75"))
            p.drawString(50, y, "Payment History")
            y -= 15

            pay_data = [["#", "Date", "Amount (Rs.)", "Mode"]]
            for i, pay in enumerate(payments, 1):
                pay_data.append([
                    str(i),
                    localtime(pay.created_at).strftime("%d %b %Y"),
                    f"Rs. {pay.amount}",
                    pay.payment_mode or "Cash",
                ])

            pt = Table(pay_data, colWidths=[30, 160, 140, 140])
            pt.setStyle(TableStyle([
                ("BACKGROUND",      (0, 0), (-1, 0), colors.HexColor("#4da3ff")),
                ("TEXTCOLOR",       (0, 0), (-1, 0), colors.white),
                ("FONTNAME",        (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE",        (0, 0), (-1, -1), 9),
                ("ALIGN",           (0, 0), (-1, -1), "CENTER"),
                ("ROWBACKGROUNDS",  (0, 1), (-1, -1), [colors.whitesmoke, colors.white]),
                ("GRID",            (0, 0), (-1, -1), 0.4, colors.grey),
                ("TOPPADDING",      (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING",   (0, 0), (-1, -1), 5),
            ]))
            pt.wrapOn(p, width, height)
            pay_h = len(pay_data) * 22
            pt.drawOn(p, 50, y - pay_h)
            y -= pay_h + 20

        # Terms & Conditions
        p.setFont("Helvetica-Bold", 9)
        p.setFillColor(colors.HexColor("#333333"))
        p.drawString(50, y, "Terms & Conditions:")
        y -= 14
        terms = [
            "1. The amount paid once is non-refundable.",
            "2. The student should strictly adhere to the batch / schedule timings specified by the centre.",
            "3. Student is expected to produce this receipt at the time of collecting the course completion certificate.",
            "4. Fast Learning Technologies reserves the right to change batch timings with prior notice.",
        ]
        p.setFont("Helvetica", 8)
        p.setFillColor(colors.HexColor("#555555"))
        for line in terms:
            p.drawString(55, y, line)
            y -= 13

        # Signature Block
        y -= 15
        p.setStrokeColor(colors.HexColor("#999999"))
        p.setLineWidth(0.8)
        p.line(width - 220, y, width - 50, y)
        p.setFont("Helvetica-Bold", 9)
        p.setFillColor(colors.black)
        p.drawCentredString(width - 135, y - 12, "Authorised Signatory")
        p.setFont("Helvetica", 7.5)
        p.setFillColor(colors.HexColor("#777777"))
        p.drawCentredString(width - 135, y - 24, "Fast Learning Technologies Pvt. Ltd.")

        # Footer
        p.setFillColor(colors.HexColor("#4f5d75"))
        p.rect(0, 0, width, 38, fill=1, stroke=0)
        p.setFillColor(colors.white)
        p.setFont("Helvetica-Bold", 9)
        p.drawCentredString(width / 2, 23,
            "This is a digitally generated receipt. Physical signature is not required.")
        p.setFont("Helvetica", 8)
        p.drawCentredString(width / 2, 11,
            "Fast Learning Technologies Pvt. Ltd.  |  fastlearningtechnologies.com  |  Mob: +91 9663550666")

        p.save()
        buffer.seek(0)
        response = HttpResponse(buffer, content_type="application/pdf")
        response["Content-Disposition"] = (
            f'attachment; filename="fee_receipt_{student.student_id}.pdf"'
        )
        return response


# ============================================================
# CERTIFICATE GENERATOR PDF
# ============================================================
class CertificateGeneratorView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        try:
            student = Student.objects.get(pk=pk)
        except Student.DoesNotExist:
            return Response({"error": "Student not found"}, status=status.HTTP_404_NOT_FOUND)

        if student.course_status != "completed":
            return Response({"error": "Certificate only available after course completion"}, status=status.HTTP_400_BAD_REQUEST)

        # Landscape A4
        PAGE_W, PAGE_H = A4[1], A4[0]

        buffer = io.BytesIO()
        p = canvas.Canvas(buffer, pagesize=(PAGE_W, PAGE_H))

        # Gold Border
        p.setStrokeColor(colors.HexColor("#c9a84c"))
        p.setLineWidth(8)
        p.rect(20, 20, PAGE_W - 40, PAGE_H - 40, fill=0, stroke=1)
        p.setLineWidth(2)
        p.rect(30, 30, PAGE_W - 60, PAGE_H - 60, fill=0, stroke=1)

        # Organisation Name
        p.setFillColor(colors.HexColor("#4f5d75"))
        p.setFont("Helvetica-Bold", 28)
        p.drawCentredString(PAGE_W / 2, PAGE_H - 90, "FAST LEARNING TECHNOLOGIES")

        # Certificate Title
        p.setFillColor(colors.HexColor("#c9a84c"))
        p.setFont("Helvetica-Bold", 22)
        p.drawCentredString(PAGE_W / 2, PAGE_H - 130, "CERTIFICATE OF COMPLETION")

        # Divider Lines
        p.setStrokeColor(colors.HexColor("#c9a84c"))
        p.setLineWidth(1.5)
        p.line(100, PAGE_H - 145, PAGE_W - 100, PAGE_H - 145)
        p.line(100, PAGE_H - 150, PAGE_W - 100, PAGE_H - 150)

        # Body Text
        p.setFillColor(colors.black)
        p.setFont("Helvetica", 13)
        p.drawCentredString(PAGE_W / 2, PAGE_H - 195, "This is to certify that")

        # Student Name
        p.setFont("Helvetica-Bold", 30)
        p.setFillColor(colors.HexColor("#4f5d75"))
        p.drawCentredString(PAGE_W / 2, PAGE_H - 240, student.name or "Student Name")

        # Underline student name
        name_width = p.stringWidth(student.name or "Student Name", "Helvetica-Bold", 30)
        p.setStrokeColor(colors.HexColor("#4f5d75"))
        p.setLineWidth(1)
        p.line(
            PAGE_W / 2 - name_width / 2, PAGE_H - 245,
            PAGE_W / 2 + name_width / 2, PAGE_H - 245
        )

        p.setFillColor(colors.black)
        p.setFont("Helvetica", 13)
        p.drawCentredString(PAGE_W / 2, PAGE_H - 275,
                            "has successfully completed the course")

        # Course Name
        p.setFont("Helvetica-Bold", 20)
        p.setFillColor(colors.HexColor("#c9a84c"))
        p.drawCentredString(PAGE_W / 2, PAGE_H - 310, student.course or "Course Name")

        # Date Info
        p.setFillColor(colors.black)
        p.setFont("Helvetica", 11)
        issue_date = localdate().strftime("%d %B %Y")
        p.drawCentredString(PAGE_W / 2, PAGE_H - 345,
                            f"Date of Issue: {issue_date}   |   Student ID: {student.student_id}")

        # Footer Signatures
        sig_y = 70
        p.setFont("Helvetica-Bold", 11)
        p.setFillColor(colors.HexColor("#4f5d75"))

        # Left signature
        p.setStrokeColor(colors.HexColor("#4f5d75"))
        p.setLineWidth(1)
        p.line(80, sig_y + 18, 230, sig_y + 18)
        p.drawCentredString(155, sig_y, "Director")
        p.setFont("Helvetica", 9)
        p.drawCentredString(155, sig_y - 14, "Fast Learning Technologies")

        # Right signature
        p.setFont("Helvetica-Bold", 11)
        p.line(PAGE_W - 230, sig_y + 18, PAGE_W - 80, sig_y + 18)
        p.drawCentredString(PAGE_W - 155, sig_y, "Training Head")
        p.setFont("Helvetica", 9)
        p.drawCentredString(PAGE_W - 155, sig_y - 14, "Fast Learning Technologies")

        # Cert ID watermark
        p.setFillColor(colors.HexColor("#eeeeee"))
        p.setFont("Helvetica", 8)
        cert_id = f"Cert ID: LMT-{student.student_id}-{localdate().strftime('%Y')}"
        p.drawCentredString(PAGE_W / 2, 38, cert_id)

        p.save()
        buffer.seek(0)
        response = HttpResponse(buffer, content_type="application/pdf")
        response["Content-Disposition"] = f'attachment; filename="certificate_{student.student_id}.pdf"'
        return response


# ============================================================
# STUDENT LIST EXCEL EXPORT
# ============================================================
class StudentListExcelView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        students = Student.objects.all().order_by("-created_at")

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Students"

        # Styles
        header_fill   = PatternFill("solid", fgColor="4F5D75")
        header_font   = Font(bold=True, color="FFFFFF", size=11)
        center_align  = Alignment(horizontal="center", vertical="center")
        border_side   = Side(style="thin", color="BBBBBB")
        thin_border   = Border(left=border_side, right=border_side,
                               top=border_side, bottom=border_side)
        alt_fill      = PatternFill("solid", fgColor="F0F4FF")

        headers = [
            "S.No", "Student ID", "Name", "Mobile", "Email",
            "Course", "Branch", "Training Mode", "Joining Date",
            "Course Status", "Total Fee (₹)", "Paid Fee (₹)", "Pending Fee (₹)",
        ]
        col_widths = [6, 14, 22, 14, 26, 22, 14, 16, 14, 14, 14, 12, 14]

        # Header Row
        ws.row_dimensions[1].height = 28
        for col_num, (header, width) in enumerate(zip(headers, col_widths), 1):
            cell = ws.cell(row=1, column=col_num, value=header)
            cell.fill      = header_fill
            cell.font      = header_font
            cell.alignment = center_align
            cell.border    = thin_border
            ws.column_dimensions[
                openpyxl.utils.get_column_letter(col_num)
            ].width = width

        # Data Rows
        for row_num, student in enumerate(students, 2):
            row_fill = alt_fill if row_num % 2 == 0 else None
            data = [
                row_num - 1,
                student.student_id,
                student.name,
                student.mobile,
                student.email,
                student.course,
                student.branch,
                student.training_mode,
                student.joining_date.strftime("%d-%m-%Y") if student.joining_date else "",
                "Completed" if student.course_status == "completed" else "In Progress",
                float(student.total_fee),
                float(student.paid_fee),
                float(student.pending_fee),
            ]
            ws.row_dimensions[row_num].height = 20
            for col_num, value in enumerate(data, 1):
                cell = ws.cell(row=row_num, column=col_num, value=value)
                cell.alignment = center_align
                cell.border    = thin_border
                if row_fill:
                    cell.fill = row_fill
                # Fee columns — red if pending
                if col_num == 13 and isinstance(value, float) and value > 0:
                    cell.font = Font(color="CC0000", bold=True)

        # Summary Row
        last_row = len(students) + 2
        ws.cell(row=last_row, column=1, value="TOTAL").font = Font(bold=True)
        ws.cell(row=last_row, column=1).fill = PatternFill("solid", fgColor="4DA3FF")

        for col, attr in [(11, "total_fee"), (12, "paid_fee"), (13, "pending_fee")]:
            total_val = sum(float(getattr(s, attr)) for s in students)
            cell = ws.cell(row=last_row, column=col, value=total_val)
            cell.font      = Font(bold=True)
            cell.fill      = PatternFill("solid", fgColor="4DA3FF")
            cell.alignment = center_align
            cell.border    = thin_border

        # Freeze header
        ws.freeze_panes = "A2"

        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)

        filename = f"students_{localdate().strftime('%Y%m%d')}.xlsx"
        response = HttpResponse(
            buffer,
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )
        response["Content-Disposition"] = f'attachment; filename="{filename}"'
        return response


# ============================================================
# YE VIEWS.PY MEIN ADD KARO — Existing code ke BAAD
# ============================================================
# IMPORTS ke saath ye bhi add karo file ke top mein:
#   from .models import (..., StudentInstallment)
#   from .serializers import (..., StudentInstallmentSerializer)
#   from django.core.mail import send_mail
#   from django.conf import settings
# ============================================================


# ============================================================
# STUDENT LIST CREATE VIEW — EXISTING POST METHOD UPDATE KARO
# Sirf post() method ke andar, StudentPayment.objects.create ke BAAD
# ye installment logic add karo:
# ============================================================
#
#   payment_plan = request.data.get("payment_plan", "full")
#   installments_data = request.data.get("installments", [])
#
#   # Installment 1 — already paid, track karo
#   if payment_plan != "full" and paid_fee > 0:
#       StudentInstallment.objects.create(
#           student=student,
#           installment_number=1,
#           amount=paid_fee,
#           due_date=student.joining_date,
#           paid_date=student.joining_date,
#           status="paid",
#       )
#
#   # Baaki installments — pending
#   for inst in installments_data:
#       StudentInstallment.objects.create(
#           student=student,
#           installment_number=inst["installment_number"],
#           amount=Decimal(str(inst["amount"])),
#           due_date=inst["due_date"],
#           status="pending",
#       )
# ============================================================


# ============================================================
# INSTALLMENT VIEWS — NEW — copy-paste karo views.py mein
# ============================================================

class StudentInstallmentView(APIView):
    """Student ke installments dekhna aur mark paid karna"""
    permission_classes = [IsAuthenticated]

    def get(self, request, student_id):
        try:
            student = Student.objects.get(pk=student_id)
        except Student.DoesNotExist:
            return Response({"error": "Student not found"}, status=status.HTTP_404_NOT_FOUND)

        installments = StudentInstallment.objects.filter(student=student)
        return Response(StudentInstallmentSerializer(installments, many=True).data)

    def patch(self, request, student_id):
        """Mark installment as paid"""
        installment_id = request.data.get("installment_id")
        try:
            installment = StudentInstallment.objects.get(pk=installment_id, student_id=student_id)
        except StudentInstallment.DoesNotExist:
            return Response({"error": "Installment not found"}, status=status.HTTP_404_NOT_FOUND)

        if installment.status == "paid":
            return Response({"error": "Already paid"}, status=status.HTTP_400_BAD_REQUEST)

        payment_mode = request.data.get("payment_mode", "Cash")

        # StudentPayment record bhi banao
        StudentPayment.objects.create(
            student=installment.student,
            amount=installment.amount,
            payment_mode=payment_mode,
        )

        installment.status = "paid"
        installment.paid_date = localdate()
        installment.save()

        return Response({
            "message": f"Installment {installment.installment_number} marked as paid",
            "installment": StudentInstallmentSerializer(installment).data,
        })


# ============================================================
# INSTALLMENT REMINDER SEND — Admin trigger (manual / cron)
# ============================================================
class SendInstallmentRemindersView(APIView):
    """
    Admin manually trigger kar sakta hai, ya cron se management command chalao.
    GET /api/installments/send-reminders/
    """
    permission_classes = [IsAuthenticated, IsAdminUser]

    def get(self, request):
        today = localdate()
        count = _send_reminders_for_date(today)
        return Response({"message": f"{count} reminders sent for {today}"})


def _send_email_reminder(student, installment):
    """Send email reminder for due installment"""
    from django.core.mail import send_mail
    from django.conf import settings

    # If no email is provided, skip sending
    if not student.email:
        return

    subject = f"Fee Installment Due Today — {student.name} | Fast Learning Technologies"

    message = f"""
Dear {student.name},

We hope you are doing well.

This is a gentle reminder that your fee installment for the course "{student.course}" at Fast Learning Technologies is due today.

Installment Details:
- Installment Number : {installment.installment_number}
- Due Date           : {installment.due_date.strftime('%d %B %Y')}
- Amount Due         : Rs. {installment.amount}

We kindly request you to make the payment at your earliest convenience.

If you have already completed the payment, please ignore this message.

Thank you for your attention.

Warm regards,  
Fast Learning Technologies  
Mobile: +91 9663550666  
Website: fastlearningtechnologies.com
    """.strip()

    send_mail(
        subject=subject,
        message=message,
        from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@fastlearningtechnologies.com'),
        recipient_list=[student.email],
        fail_silently=False,
    )

def _send_whatsapp_reminder(student, installment):
    """WhatsApp reminder for installment - FIXED"""
    import requests
    from django.conf import settings
    
    api_key = settings.MYOPERATOR_WHATSAPP_API_KEY
    company_id = settings.MYOPERATOR_COMPANY_ID
    
    phone = student.mobile
    if not phone:
        return False
    
    # Clean phone number
    phone_clean = ''.join(filter(str.isdigit, phone))
    if len(phone_clean) == 10:
        phone = "91" + phone_clean
    
    # ✅ CORRECT MESSAGE
    message = f"""📢 *Fast Learning Technologies* - Fee Reminder

Dear {student.name},

This is a reminder that your installment is due:

📌 *Installment:* {installment.installment_number}
💰 *Amount:* Rs. {installment.amount}
📅 *Due Date:* {installment.due_date.strftime('%d %B %Y')}

Please make the payment at your earliest convenience.

For any queries, contact us at +91 9663550666

Thank you,
Fast Learning Technologies Team"""
    
    url = "https://publicapi.myoperator.co/chat/messages"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    payload = {
        "company_id": company_id,
        "phone_number": phone,
        "message": message
    }
    
    try:
        resp = requests.post(url, json=payload, headers=headers, timeout=10)
        return resp.status_code == 200
    except Exception as e:
        print(f"WhatsApp error: {e}")
        return False



def _send_pending_fee_reminders():
    """
    AUTOMATIC - Har din pending fee wale students ko reminder bhejega
    Celery Beat se daily 8 AM ko call hoga
    """
    import logging
    logger = logging.getLogger(__name__)
    
    today = localdate()
    
    # Active students jinka pending fee > 0 hai
    # Aur jo installment plan pe nahi hain (kyunki unka already alag reminder hai)
    students = Student.objects.filter(
        active=True,
        pending_fee__gt=0,
        course_status__in=['ongoing', 'pending']  # Completed nahi
    )
    
    count = 0
    for student in students:
        # Skip if no contact info
        if not student.mobile and not student.email:
            logger.warning(f"No contact for {student.name}")
            continue
        
        # Check if already sent reminder today (optional - to avoid spam)
        # You can add a last_reminder_sent field in Student model
        # For now, sending daily is fine
        
        # EMAIL REMINDER
        email_sent = False
        if student.email:
            try:
                _send_pending_fee_email(student)
                email_sent = True
                logger.info(f"✅ Pending fee EMAIL sent to {student.name} ({student.email})")
            except Exception as e:
                logger.error(f"❌ Email failed for {student.name}: {e}")
        
        # WHATSAPP REMINDER
        whatsapp_sent = False
        if student.mobile:
            try:
                _send_pending_fee_whatsapp(student)
                whatsapp_sent = True
                logger.info(f"✅ Pending fee WHATSAPP sent to {student.name} ({student.mobile})")
            except Exception as e:
                logger.error(f"❌ WhatsApp failed for {student.name}: {e}")
        
        if email_sent or whatsapp_sent:
            count += 1
    
    logger.info(f"📊 Total pending fee reminders sent: {count} on {today}")
    return count

def _send_pending_fee_email(student):
    """Email for pending fee students"""
    from django.core.mail import send_mail
    from django.conf import settings
    
    if not student.email:
        return
    
    subject = f"⚠️ Fee Payment Reminder - {student.name} | Fast Learning Technologies"
    
    message = f"""
Dear {student.name},

We hope you are learning well at Fast Learning Technologies.

This is an automated reminder regarding your pending course fee.

📊 *Fee Summary for {student.course}:*
━━━━━━━━━━━━━━━━━━━━━━━
💰 Total Fee:      Rs. {student.total_fee}
✓ Paid Amount:    Rs. {student.paid_fee}
⚠️ Pending Amount:  Rs. {student.pending_fee}
━━━━━━━━━━━━━━━━━━━━━━━

Please clear your pending fee at the earliest to continue uninterrupted learning.

📞 For any queries, contact us at +91 9663550666

Thank you,
Fast Learning Technologies Team
    """.strip()
    
    send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[student.email],
        fail_silently=False,
    )

def _send_pending_fee_whatsapp(student):
    """WhatsApp for pending fee students"""
    import requests
    from django.conf import settings
    
    api_key = settings.MYOPERATOR_WHATSAPP_API_KEY
    company_id = settings.MYOPERATOR_COMPANY_ID
    
    phone = student.mobile
    if not phone:
        return
    
    phone_clean = ''.join(filter(str.isdigit, phone))
    if len(phone_clean) == 10:
        phone = "91" + phone_clean
    
    message = f"""📢 *Fee Payment Reminder* - Fast Learning Technologies

Dear {student.name},

Your pending course fee needs attention:

📚 *Course:* {student.course}
⚠️ *Pending Amount:* Rs. {student.pending_fee}
💰 *Total Fee:* Rs. {student.total_fee}
✓ *Paid:* Rs. {student.paid_fee}

Please clear your dues at the earliest.

For payment assistance, contact: +91 9663550666

Thank you,
Fast Learning Technologies Team"""
    
    url = "https://publicapi.myoperator.co/chat/messages"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    payload = {
        "company_id": company_id,
        "phone_number": phone,
        "message": message
    }
    
    try:
        requests.post(url, json=payload, headers=headers, timeout=10)
    except Exception as e:
        print(f"WhatsApp error: {e}")
def _send_reminders_for_date(target_date):
    """
    Yeh function dono type ke reminders bhejega:
    1. Installment wale students ko
    2. Pending fee wale students ko (jo installment pe nahi hain)
    """
    import logging
    logger = logging.getLogger(__name__)
    
    # ========================================
    # PART 1: Installment reminders
    # ========================================
    installments = StudentInstallment.objects.filter(
        due_date__lte=target_date,
        status="pending",
    ).select_related("student")
    
    installment_count = 0
    for inst in installments:
        student = inst.student
        
        if not student.mobile and not student.email:
            logger.warning(f"⚠️ No contact info for {student.name}")
            continue
        
        # Email
        if student.email:
            try:
                _send_email_reminder(student, inst)
                logger.info(f"✅ Installment EMAIL → {student.name}")
            except Exception as e:
                logger.error(f"❌ Email FAILED → {student.name}: {e}")
        
        # WhatsApp
        if student.mobile:
            try:
                _send_whatsapp_reminder(student, inst)
                logger.info(f"✅ Installment WHATSAPP → {student.name}")
            except Exception as e:
                logger.error(f"❌ WhatsApp FAILED → {student.name}: {e}")
        
        installment_count += 1
    
    # ========================================
    # PART 2: Pending fee reminders (non-installment students)
    # ========================================
    pending_count = _send_pending_fee_reminders()  # ✅ AUTO
    
    total = installment_count + pending_count
    logger.info(f"📊 TOTAL REMINDERS: {installment_count} installments + {pending_count} pending fee = {total}")
    return total

class AdminAttendanceExcelView(APIView):
    permission_classes = [IsAuthenticated, IsAdminUser]

    def get(self, request):
        try:
            user_id = request.query_params.get("user_id")
            month_str = request.query_params.get("month")  # format: 2026-03

            if not user_id or not month_str:
                return Response({"error": "user_id and month required"}, status=400)

            user = User.objects.get(pk=user_id)
            year, month = map(int, month_str.split('-'))
            first_day = dt_mod.date(year, month, 1)
            if month == 12:
                last_day = dt_mod.date(year+1, 1, 1) - dt_mod.timedelta(days=1)
            else:
                last_day = dt_mod.date(year, month+1, 1) - dt_mod.timedelta(days=1)

            # Attendance records
            qs = Attendance.objects.filter(
                user=user, created_at__year=year, created_at__month=month
            ).order_by("created_at")

            att_map = {}
            last_in = None
            for log in qs:
                lc = localtime(log.created_at)
                dk = str(lc.date())
                if dk not in att_map:
                    att_map[dk] = {'start': None, 'end': None, 'seconds': 0}
                if log.action == 'IN':
                    last_in = lc
                    if not att_map[dk]['start']:
                        att_map[dk]['start'] = lc.strftime("%I:%M %p")
                elif log.action == 'OUT' and last_in:
                    att_map[dk]['end'] = lc.strftime("%I:%M %p")
                    att_map[dk]['seconds'] += (lc - last_in).total_seconds()
                    last_in = None

            # Leaves (only approved/pending, not rejected)
            leaves = Leave.objects.filter(
                user=user, from_date__lte=last_day, to_date__gte=first_day
            ).exclude(status='rejected')
            LEAVE_LABELS = {'CL': 'Casual Leave', 'SL': 'Sick Leave',
                            'EL': 'Earned Leave', 'OH': 'Optional Holiday'}
            leave_map = {}
            for lv in leaves:
                curr = lv.from_date
                while curr <= lv.to_date:
                    if curr.month == month:
                        leave_map[str(curr)] = {
                            'type_label': LEAVE_LABELS.get(lv.leave_type, lv.leave_type),
                            'status': lv.status,
                        }
                    curr += dt_mod.timedelta(days=1)

            def fmt_sec(s):
                return f"{int(s//3600)}h {int((s%3600)//60):02d}m" if s else '-'

            # Build Excel
            wb = openpyxl.Workbook()
            ws = wb.active
            ws.title = f"{first_day.strftime('%b %Y')}"

            # Styles
            hdr_fill = PatternFill("solid", fgColor="4F5D75")
            hdr_font = Font(bold=True, color="FFFFFF", size=11)
            ctr = Alignment(horizontal="center", vertical="center")
            bd = Side(style="thin", color="BBBBBB")
            thin = Border(left=bd, right=bd, top=bd, bottom=bd)
            fill_pres = PatternFill("solid", fgColor="D4EDDA")
            fill_abs = PatternFill("solid", fgColor="F8D7DA")
            fill_leave = PatternFill("solid", fgColor="FFF3CD")
            fill_sum = PatternFill("solid", fgColor="4DA3FF")

            # Title
            ws.merge_cells("A1:G1")
            tc = ws.cell(row=1, column=1,
                         value=f"Attendance Report — {user.username} — {first_day.strftime('%B %Y')}")
            tc.font = Font(bold=True, size=13, color="FFFFFF")
            tc.fill = hdr_fill
            tc.alignment = ctr
            ws.row_dimensions[1].height = 28

            # Headers
            cols = ["Date", "Day", "IN Time", "OUT Time", "Hours Worked", "Status", "Leave Type"]
            wids = [15, 10, 12, 12, 14, 16, 22]
            for ci, (h, w) in enumerate(zip(cols, wids), 1):
                cell = ws.cell(row=2, column=ci, value=h)
                cell.fill = hdr_fill
                cell.font = hdr_font
                cell.alignment = ctr
                cell.border = thin
                ws.column_dimensions[openpyxl.utils.get_column_letter(ci)].width = w
            ws.row_dimensions[2].height = 22

            today_date = localdate()
            total_secs = present_cnt = absent_cnt = leave_cnt = 0
            dr = 3
            curr = first_day
            while curr <= last_day:
                ds = str(curr)
                is_fut = curr > today_date
                att = att_map.get(ds, {})
                lv = leave_map.get(ds)

                in_t = att.get('start') or '-'
                out_t = att.get('end') or '-'
                secs = att.get('seconds', 0)
                hrs = fmt_sec(secs)

                att_status = get_attendance_status(
                    has_start=bool(att.get('start')),
                    has_end=bool(att.get('end')),
                    seconds=secs,
                )

                if att.get('start') and att_status == 'present':
                    status_val = 'Present'
                    rfill = fill_pres
                    lv_label = ''
                    present_cnt += 1
                    total_secs += secs
                elif att.get('start') and att_status == 'half_day':
                    status_val = 'Half Day'
                    rfill = fill_leave
                    lv_label = ''
                    total_secs += secs
                elif att.get('start'):
                    status_val = 'Absent'
                    rfill = fill_abs
                    lv_label = ''
                    absent_cnt += 1
                    total_secs += secs
                elif lv:
                    status_val = f"Leave ({lv['status'].capitalize()})"
                    rfill = fill_leave
                    lv_label = lv['type_label']
                    leave_cnt += 1
                elif is_fut:
                    status_val = '-'
                    rfill = None
                    lv_label = ''
                else:
                    status_val = 'Absent'
                    rfill = fill_abs
                    lv_label = ''
                    absent_cnt += 1

                row_data = [
                    curr.strftime("%d %b %Y"),
                    curr.strftime("%A"),
                    in_t, out_t,
                    hrs if att.get('start') else '-',
                    status_val, lv_label
                ]
                for ci, val in enumerate(row_data, 1):
                    cell = ws.cell(row=dr, column=ci, value=val)
                    cell.alignment = ctr
                    cell.border = thin
                    if rfill:
                        cell.fill = rfill

                ws.row_dimensions[dr].height = 18
                curr += dt_mod.timedelta(days=1)
                dr += 1

            # Summary
            sr = dr + 1
            for label, val in [
                ("Total Present", present_cnt),
                ("Total Absent", absent_cnt),
                ("Total Leaves", leave_cnt),
                ("Total Working Hours", fmt_sec(total_secs)),
            ]:
                ws.cell(row=sr, column=1, value=label).font = Font(bold=True)
                ws.cell(row=sr, column=2, value=val).font = Font(bold=True)
                ws.cell(row=sr, column=1).fill = fill_sum
                ws.cell(row=sr, column=2).fill = fill_sum
                ws.cell(row=sr, column=1).alignment = ctr
                ws.cell(row=sr, column=2).alignment = ctr
                sr += 1

            ws.freeze_panes = "A3"
            buf = io.BytesIO()
            wb.save(buf)
            buf.seek(0)

            filename = f"attendance_{user.username}_{month_str}.xlsx"
            response = HttpResponse(
                buf,
                content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            )
            response["Content-Disposition"] = f'attachment; filename="{filename}"'
            return response

        except Exception as e:
            import traceback
            traceback.print_exc()
            return Response({"error": str(e)}, status=500)

# ============================================================
# ATTENDANCE STATUS HELPER
# ============================================================
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.http import HttpResponse
from django.utils import timezone
from enquiries.models import Student
import io
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
import traceback as tb
from reportlab.lib.utils import ImageReader
import os
from django.conf import settings

class TaxInvoiceView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request, pk):
        try:
            student = Student.objects.get(pk=pk)
        except Student.DoesNotExist:
            return Response({"error": "Student not found"}, status=status.HTTP_404_NOT_FOUND)

        try:
            buffer = io.BytesIO()
            p = canvas.Canvas(buffer, pagesize=A4)
            width, height = A4

            def amount_words(n):
                ones = ["","One","Two","Three","Four","Five","Six","Seven",
                        "Eight","Nine","Ten","Eleven","Twelve","Thirteen",
                        "Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"]
                tens = ["","","Twenty","Thirty","Forty","Fifty",
                        "Sixty","Seventy","Eighty","Ninety"]
                try:
                    n = int(float(n))
                except:
                    return "Zero"
                
                if n == 0: 
                    return "Zero"
                if n < 20: 
                    return ones[n]
                if n < 100: 
                    return tens[n//10] + (" " + ones[n%10] if n%10 else "")
                if n < 1000: 
                    return ones[n//100] + " Hundred" + (" " + amount_words(n%100) if n%100 else "")
                if n < 100000: 
                    return amount_words(n//1000) + " Thousand" + (" " + amount_words(n%1000) if n%1000 else "")
                return amount_words(n//100000) + " Lakh" + (" " + amount_words(n%100000) if n%100000 else "")

            def hline(y, x1=30, x2=None, lw=0.5, color="#000000"):
                _x2 = x2 if x2 is not None else width - 30
                p.setStrokeColor(colors.HexColor(color))
                p.setLineWidth(lw)
                p.line(x1, y, _x2, y)

            # Handle zero or None total_fee
            total_invoice = float(student.total_fee) if student.total_fee else 0.0
            
            if total_invoice <= 0:
                return Response({"error": "Invalid invoice amount"}, status=status.HTTP_400_BAD_REQUEST)
            
            taxable = round(total_invoice / 1.18, 2)
            cgst = round(taxable * 0.09, 2)
            sgst = round(taxable * 0.09, 2)
            round_off = round(total_invoice - (taxable + cgst + sgst), 2)

            # Safe payment mode retrieval
            last_payment = None
            if hasattr(student, 'payments'):
                last_payment = student.payments.order_by("-created_at").first()
            pay_mode = last_payment.payment_mode if last_payment else "Cash"
            
            # Proper date handling
            if student.joining_date:
                invoice_date = student.joining_date.strftime("%d-%m-%Y")
            else:
                invoice_date = timezone.localdate().strftime("%d-%m-%Y")
            
            # Proper invoice number handling
            invoice_no = f"INV-{student.id:06d}"
            student_id_display = getattr(student, 'student_id', f"STU-{student.id:06d}")

            # Draw outer border
            p.setStrokeColor(colors.black)
            p.setLineWidth(1)
            p.rect(30, 30, width - 60, height - 60, fill=0, stroke=1)

            y = height - 30

            # ── Header Section ──────────────────────────────────────────
            # Logo in top-left corner
            logo_path = None
            search_paths = [
                os.path.join(settings.BASE_DIR, "learnmore", "media", "logo.jpeg"),
                os.path.join(settings.BASE_DIR, "learnmore", "media", "logo.jpg"),
                os.path.join(settings.BASE_DIR, "learnmore", "media", "logo.png"),
                os.path.join(settings.BASE_DIR, "media", "logo.jpeg"),
                os.path.join(settings.BASE_DIR, "media", "logo.jpg"),
                os.path.join(settings.BASE_DIR, "media", "logo.png"),
            ]
            for path in search_paths:
                if os.path.exists(path):
                    logo_path = path
                    break

            if logo_path:
                try:
                    p.drawImage(
                        logo_path,
                        34,
                        y - 32,
                        width=70,
                        height=28,
                        preserveAspectRatio=True,
                    )
                except Exception as logo_error:
                    print(f"Error drawing logo: {logo_error}")
                    # Fallback text if logo fails
                    p.setFont("Helvetica-Bold", 8)
                    p.setFillColor(colors.black)
                    p.drawString(38, y - 12, "Fast Learning")
                    p.setFont("Helvetica", 7)
                    p.drawString(38, y - 22, "Technologies")
            else:
                # Fallback text if no logo found
                p.setFont("Helvetica-Bold", 8)
                p.setFillColor(colors.black)
                p.drawString(38, y - 12, "Fast Learning")
                p.setFont("Helvetica", 7)
                p.drawString(38, y - 22, "Technologies")

            p.setFont("Helvetica-Bold", 13)
            p.setFillColor(colors.black)
            p.drawCentredString(width / 2, y - 16, "TAX INVOICE")
            y -= 34
            hline(y)

            # ── Company Details Section ─────────────────────────────────
            p.setFillColor(colors.HexColor("#1a2e4a"))
            p.rect(30, y - 22, width - 60, 22, fill=1, stroke=0)
            p.setFillColor(colors.white)
            p.setFont("Helvetica-Bold", 11)
            p.drawString(36, y - 15, "Fast Learning Technologies Private Limited")
            p.setFont("Helvetica-Bold", 9)
            p.drawString(width - 230, y - 9, "GSTIN")
            p.setFont("Helvetica", 9)
            p.drawString(width - 195, y - 9, "29AAHCE2906M1ZB")
            p.setFont("Helvetica-Bold", 8)
            p.drawString(width - 230, y - 18, "Invoice No.")
            p.setFont("Helvetica", 8)
            p.drawString(width - 170, y - 18, invoice_no)
            y -= 22

            # ── Address Section ─────────────────────────────────────────
            p.setFillColor(colors.black)
            p.setFont("Helvetica", 8)
            p.drawString(36, y - 10, "2JRC+443, Rajendra Infotech Rd, Manayata Tech Park,")
            p.setFont("Helvetica-Bold", 8)
            p.drawString(width - 200, y - 10, "Invoice Date:")
            p.setFont("Helvetica", 8)
            p.drawString(width - 135, y - 10, invoice_date)
            y -= 13

            p.drawString(36, y - 10, "Nagavara, Bengaluru, Karnataka 560045")
            y -= 13
            p.drawString(36, y - 10, "Contact No: +91 9663550666")
            y -= 18
            hline(y)

            # ── Customer Details Section ────────────────────────────────
            y -= 4
            p.setFont("Helvetica-Bold", 8)
            p.drawString(36, y - 10, "Customer Details")
            y -= 14

            customer_name    = getattr(student, 'name', None) or "—"
            customer_email   = getattr(student, 'email', None) or "—"
            customer_address = getattr(student, 'address', None) or "Bangalore"
            customer_mobile  = getattr(student, 'mobile', None) or "—"

            p.setFont("Helvetica-Bold", 8)
            p.drawString(36, y - 10, "Name:")
            p.setFont("Helvetica", 8)
            p.drawString(110, y - 10, str(customer_name))
            y -= 13

            p.setFont("Helvetica-Bold", 8)
            p.drawString(36, y - 10, "EMAIL ID:")
            p.setFont("Helvetica", 8)
            p.drawString(110, y - 10, str(customer_email))
            y -= 13

            p.setFont("Helvetica-Bold", 8)
            p.drawString(36, y - 10, "Address:")
            p.setFont("Helvetica", 8)
            p.drawString(110, y - 10, str(customer_address))
            y -= 13

            p.setFont("Helvetica-Bold", 8)
            p.drawString(36, y - 10, "Mobile No:")
            p.setFont("Helvetica", 8)
            p.drawString(100, y - 10, str(customer_mobile))
            
            p.setFont("Helvetica-Bold", 8)
            p.drawString(300, y - 10, "Mode of Payment:")
            p.setFont("Helvetica", 8)
            p.drawString(400, y - 10, str(pay_mode))
            y -= 16
            hline(y)

            # ── Table Header ────────────────────────────────────────────
            COL_X = [30, 55, 340, 410, 450, 510]
            COL_W = [25, 285, 70, 40, 60, 55]
            CTR = [COL_X[i] + COL_W[i]/2 for i in range(5)] + [COL_X[5] + (width - 30 - COL_X[5])/2]

            HDR_H = 26
            p.setFillColor(colors.HexColor("#1a2e4a"))
            p.rect(30, y - HDR_H, width - 60, HDR_H, fill=1, stroke=0)
            p.setStrokeColor(colors.white)
            p.setLineWidth(0.4)
            for cx in COL_X[1:]:
                p.line(cx, y, cx, y - HDR_H)

            p.setFillColor(colors.white)
            p.setFont("Helvetica-Bold", 7.5)
            for i, (line1, line2) in enumerate([
                ("S", "No."), 
                ("DESCRIPTION OF COURSE", ""), 
                ("HSN Code", ""),
                ("Qty", ""), 
                ("Rate", "(Rs)"), 
                ("Taxable Amount", "(Rs)"),
            ]):
                if line2:
                    p.drawCentredString(CTR[i], y - 10, line1)
                    p.drawCentredString(CTR[i], y - 19, line2)
                else:
                    p.drawCentredString(CTR[i], y - 15, line1)

            y -= HDR_H

            # ── Table Row ───────────────────────────────────────────────
            ROW_H = 22
            p.setFillColor(colors.black)
            p.setFont("Helvetica", 8)
            p.setStrokeColor(colors.black)
            p.setLineWidth(0.3)
            for cx in COL_X[1:]:
                p.line(cx, y, cx, y - ROW_H)

            p.drawCentredString(CTR[0], y - 14, "1")
            course_name = getattr(student, 'course', None) or "Course"
            if len(str(course_name)) > 55:
                course_name = str(course_name)[:52] + "..."
            p.drawString(COL_X[1] + 4, y - 14, str(course_name))
            p.drawCentredString(CTR[2], y - 14, "999999")
            p.drawCentredString(CTR[3], y - 14, "1")
            p.drawCentredString(CTR[4], y - 14, f"{taxable:,.2f}")
            p.drawCentredString(CTR[5], y - 14, f"{taxable:,.2f}")
            y -= ROW_H

            # Fill remaining blank rows
            for _ in range(16):
                p.setStrokeColor(colors.black)
                p.setLineWidth(0.3)
                for cx in COL_X[1:]:
                    p.line(cx, y, cx, y - ROW_H)
                y -= ROW_H

            hline(y)

            # ── Tax Summary Section ─────────────────────────────────────
            tax_items = [
                ("Total Taxable Value", f"{taxable:,.2f}", True, "#1a2e4a"),
                ("Amount of IGST", "0.00%       0.00", False, None),
                ("Amount of CGST", f"9.00%       {cgst:,.2f}", False, None),
                ("Amount of SGST", f"9.00%       {sgst:,.2f}", False, None),
                ("Round Off", f"{round_off:,.2f}", False, None),
            ]
            
            for label, val, bold, bg in tax_items:
                TH = 14
                if bg:
                    p.setFillColor(colors.HexColor(bg))
                    p.rect(30, y - TH, width - 60, TH, fill=1, stroke=0)
                p.setStrokeColor(colors.black)
                p.setLineWidth(0.4)
                p.rect(30, y - TH, width - 60, TH, fill=0, stroke=1)
                p.setFillColor(colors.white if bg else colors.black)
                p.setFont("Helvetica-Bold" if bold else "Helvetica", 8)
                p.drawString(36, y - 10, label)
                p.drawRightString(width - 36, y - 10, val)
                y -= TH

            # ── Total Section ───────────────────────────────────────────
            p.setFillColor(colors.HexColor("#1a2e4a"))
            p.rect(30, y - 18, width - 60, 18, fill=1, stroke=0)
            p.setFillColor(colors.white)
            p.setFont("Helvetica-Bold", 10)
            p.drawString(36, y - 13, "Total Invoice Value")
            p.drawRightString(width - 36, y - 13, f"{total_invoice:,.2f}")
            y -= 18
            hline(y)

            # ── Terms and Conditions ────────────────────────────────────
            y -= 8
            p.setFillColor(colors.black)
            p.setFont("Helvetica-Bold", 7.5)
            p.drawString(36, y, "E. & O.E")
            y -= 11
            p.setFont("Helvetica-Bold", 7.5)
            p.drawString(36, y, "Declaration :-")
            p.setFont("Helvetica", 7.5)
            p.drawString(108, y, "We declare that this invoice shows the actual price of the course described and that all particulars are true and correct.")
            y -= 11
            p.setFont("Helvetica-Bold", 7.5)
            p.drawString(36, y, "Terms and Conditions")
            y -= 11
            p.setFont("Helvetica", 7.5)
            p.drawString(42, y, "1. Total Payment Due in 30 Days")
            y -= 10
            p.drawString(42, y, "2. Please include the Invoice No. on your Cheque")
            y -= 6
            hline(y)

            # ── Authorised Signatory Section ────────────────────────────
            y -= 10
            p.setFont("Helvetica-Bold", 8)
            p.setFillColor(colors.black)
            p.drawRightString(width - 36, y, "For Fast Learning Technologies Private Limited")
            y -= 40  # space for signature
            p.drawRightString(width - 36, y, "Authorised Signatory")

            p.save()
            buffer.seek(0)
            
            response = HttpResponse(buffer, content_type="application/pdf")
            response["Content-Disposition"] = f'attachment; filename="invoice_{student_id_display}.pdf"'
            return response

        except Exception as e:
            tb.print_exc()
            return Response({
                "error": str(e), 
                "detail": tb.format_exc()
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
class EnrollmentStatsView(APIView):
    permission_classes = [IsAuthenticated, IsAdminUser]

    def get(self, request):
        from django.db.models.functions import TruncMonth
        from django.db.models import Count

        year         = int(request.GET.get("year", localdate().year))
        course_filter = request.GET.get("course", "")
        branch_filter = request.GET.get("branch", "")
        mode_filter   = request.GET.get("training_mode", "")
        month_filter  = request.GET.get("month", "")  # ← NEW

        qs = Student.objects.filter(joining_date__year=year)
        if course_filter: qs = qs.filter(course__icontains=course_filter)
        if branch_filter: qs = qs.filter(branch=branch_filter)
        if mode_filter:   qs = qs.filter(training_mode=mode_filter)
        if month_filter:  qs = qs.filter(joining_date__month=int(month_filter))  # ← NEW

        monthly = (
            qs.annotate(month=TruncMonth("joining_date"))
            .values("month")
            .annotate(count=Count("id"))
            .order_by("month")
        )

        months_map = {i: 0 for i in range(1, 13)}
        for row in monthly:
            if row["month"]:
                months_map[row["month"].month] = row["count"]

        MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun",
                       "Jul","Aug","Sep","Oct","Nov","Dec"]

        result = [
            {"month": MONTH_NAMES[i-1], "month_num": i, "count": months_map[i]}
            for i in range(1, 13)
        ]

        courses  = list(Student.objects.exclude(course="").values_list("course", flat=True).distinct())
        branches = list(Student.objects.exclude(branch="").values_list("branch", flat=True).distinct())
        modes    = list(Student.objects.exclude(training_mode="").values_list("training_mode", flat=True).distinct())

        return Response({
            "year":           year,
            "monthly":        result,
            "total":          sum(months_map.values()),
            "courses":        courses,
            "branches":       branches,
            "training_modes": modes,
        })
# ============================================================
# BULK INVOICE ZIP DOWNLOAD VIEW
# views.py mein paste karo (existing TaxInvoiceView ke baad)
#
# urls.py mein add karo:
#   path('api/invoices/bulk-download/', BulkInvoiceDownloadView.as_view()),
#
# IMPORTS zaruri hain (file ke top mein check karo):
#   import zipfile
# ============================================================

import zipfile

class BulkInvoiceDownloadView(APIView):
    """
    POST { "student_ids": [1, 2, 3, ...] }
    → Returns a ZIP file containing individual Tax Invoice PDFs
    """
    permission_classes = [IsAuthenticated, IsAdminUser]

    def post(self, request):
        student_ids = request.data.get("student_ids", [])

        if not student_ids:
            return Response(
                {"error": "student_ids list required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if len(student_ids) > 200:
            return Response(
                {"error": "Maximum 200 invoices can be downloaded at once"},
                status=status.HTTP_400_BAD_REQUEST
            )

        students = Student.objects.filter(id__in=student_ids)

        if not students.exists():
            return Response(
                {"error": "No students found for given IDs"},
                status=status.HTTP_404_NOT_FOUND
            )

        zip_buffer = io.BytesIO()

        with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zf:
            for student in students:
                try:
                    pdf_buffer = _generate_tax_invoice_pdf(student)
                    filename = f"invoice_{student.student_id or student.id}.pdf"
                    zf.writestr(filename, pdf_buffer.getvalue())
                except Exception as e:
                    # Skip failed PDFs, don't crash the whole ZIP
                    import logging
                    logging.getLogger(__name__).error(
                        f"PDF generation failed for student {student.id}: {e}"
                    )
                    continue

        zip_buffer.seek(0)

        today_str = localdate().strftime('%Y%m%d')
        response = HttpResponse(zip_buffer, content_type="application/zip")
        response["Content-Disposition"] = f'attachment; filename="invoices_{today_str}.zip"'
        return response


# ============================================================
# HELPER: _generate_tax_invoice_pdf
# TaxInvoiceView ke andar jo PDF logic hai, use extract karke
# yahan helper function bana lo taaki dono jagah use ho sake.
#
# Step 1: TaxInvoiceView.get() ke andar PDF generation code ko
#         _generate_tax_invoice_pdf(student) mein move karo.
# Step 2: TaxInvoiceView.get() mein bas call karo:
#         buffer = _generate_tax_invoice_pdf(student)
# ============================================================

def _generate_tax_invoice_pdf(student):
    """
    Returns a BytesIO buffer containing the Tax Invoice PDF for a student.
    Ye existing TaxInvoiceView ka exact same PDF logic hai,
    sirf response return ki jagah BytesIO buffer return karta hai.
    """
    from django.utils import timezone
    from reportlab.pdfgen import canvas as rl_canvas
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from django.conf import settings

    buffer = io.BytesIO()
    p = rl_canvas.Canvas(buffer, pagesize=A4)
    width, height = A4

    # ── Amount in words helper ──────────────────────────────
    def amount_words(n):
        ones = ["","One","Two","Three","Four","Five","Six","Seven",
                "Eight","Nine","Ten","Eleven","Twelve","Thirteen",
                "Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"]
        tens = ["","","Twenty","Thirty","Forty","Fifty",
                "Sixty","Seventy","Eighty","Ninety"]
        try:
            n = int(float(n))
        except:
            return "Zero"
        if n == 0: return "Zero"
        if n < 20: return ones[n]
        if n < 100: return tens[n//10] + (" " + ones[n%10] if n%10 else "")
        if n < 1000: return ones[n//100] + " Hundred" + (" " + amount_words(n%100) if n%100 else "")
        if n < 100000: return amount_words(n//1000) + " Thousand" + (" " + amount_words(n%1000) if n%1000 else "")
        return amount_words(n//100000) + " Lakh" + (" " + amount_words(n%100000) if n%100000 else "")

    def hline(y, x1=30, x2=None, lw=0.5, color="#000000"):
        _x2 = x2 if x2 is not None else width - 30
        p.setStrokeColor(colors.HexColor(color))
        p.setLineWidth(lw)
        p.line(x1, y, _x2, y)

    total_invoice = float(student.total_fee) if student.total_fee else 0.0
    if total_invoice <= 0:
        total_invoice = 0.0  # Bulk mein skip nahi karte, 0 se bana do

    taxable   = round(total_invoice / 1.18, 2)
    cgst      = round(taxable * 0.09, 2)
    sgst      = round(taxable * 0.09, 2)
    round_off = round(total_invoice - (taxable + cgst + sgst), 2)

    last_payment = student.payments.order_by("-created_at").first() if hasattr(student, 'payments') else None
    pay_mode     = last_payment.payment_mode if last_payment else "Cash"

    invoice_date  = student.joining_date.strftime("%d-%m-%Y") if student.joining_date else localdate().strftime("%d-%m-%Y")
    invoice_no    = f"INV-{student.id:06d}"
    student_id_display = getattr(student, 'student_id', f"STU-{student.id:06d}")

    # Outer border
    p.setStrokeColor(colors.black)
    p.setLineWidth(1)
    p.rect(30, 30, width - 60, height - 60, fill=0, stroke=1)

    y = height - 30

    # Logo
    logo_path = None
    search_paths = [
        os.path.join(settings.BASE_DIR, "learnmore", "media", "logo.jpeg"),
        os.path.join(settings.BASE_DIR, "learnmore", "media", "logo.jpg"),
        os.path.join(settings.BASE_DIR, "learnmore", "media", "logo.png"),
        os.path.join(settings.BASE_DIR, "media", "logo.jpeg"),
        os.path.join(settings.BASE_DIR, "media", "logo.jpg"),
        os.path.join(settings.BASE_DIR, "media", "logo.png"),
    ]
    for path in search_paths:
        if os.path.exists(path):
            logo_path = path
            break

    if logo_path:
        try:
            p.drawImage(logo_path, 34, y - 32, width=70, height=28, preserveAspectRatio=True)
        except:
            p.setFont("Helvetica-Bold", 8)
            p.setFillColor(colors.black)
            p.drawString(38, y - 12, "Fast Learning")
    else:
        p.setFont("Helvetica-Bold", 8)
        p.setFillColor(colors.black)
        p.drawString(38, y - 12, "Fast Learning")
        p.setFont("Helvetica", 7)
        p.drawString(38, y - 22, "Technologies")

    p.setFont("Helvetica-Bold", 13)
    p.setFillColor(colors.black)
    p.drawCentredString(width / 2, y - 16, "TAX INVOICE")
    y -= 34
    hline(y)

    # Company details
    p.setFillColor(colors.HexColor("#1a2e4a"))
    p.rect(30, y - 22, width - 60, 22, fill=1, stroke=0)
    p.setFillColor(colors.white)
    p.setFont("Helvetica-Bold", 11)
    p.drawString(36, y - 15, "Fast Learning Technologies Private Limited")
    p.setFont("Helvetica-Bold", 9)
    p.drawString(width - 230, y - 9, "GSTIN")
    p.setFont("Helvetica", 9)
    p.drawString(width - 195, y - 9, "29AAHCE2906M1ZB")
    p.setFont("Helvetica-Bold", 8)
    p.drawString(width - 230, y - 18, "Invoice No.")
    p.setFont("Helvetica", 8)
    p.drawString(width - 170, y - 18, invoice_no)
    y -= 22

    p.setFillColor(colors.black)
    p.setFont("Helvetica", 8)
    p.drawString(36, y - 10, "2JRC+443, Rajendra Infotech Rd, Manayata Tech Park,")
    p.setFont("Helvetica-Bold", 8)
    p.drawString(width - 200, y - 10, "Invoice Date:")
    p.setFont("Helvetica", 8)
    p.drawString(width - 135, y - 10, invoice_date)
    y -= 13
    p.drawString(36, y - 10, "Nagavara, Bengaluru, Karnataka 560045")
    y -= 13
    p.drawString(36, y - 10, "Contact No: +91 9663550666")
    y -= 18
    hline(y)

    # Customer details
    y -= 4
    p.setFont("Helvetica-Bold", 8)
    p.drawString(36, y - 10, "Customer Details")
    y -= 14

    customer_name    = getattr(student, 'name', None) or "—"
    customer_email   = getattr(student, 'email', None) or "—"
    customer_address = getattr(student, 'address', None) or "Bangalore"
    customer_mobile  = getattr(student, 'mobile', None) or "—"

    for label, val, x2_label, x2_val in [
        ("Name:", customer_name, None, None),
        ("EMAIL ID:", customer_email, None, None),
        ("Address:", customer_address, None, None),
        ("Mobile No:", customer_mobile, "Mode of Payment:", pay_mode),
    ]:
        p.setFont("Helvetica-Bold", 8)
        p.drawString(36, y - 10, label)
        p.setFont("Helvetica", 8)
        p.drawString(110, y - 10, str(val))
        if x2_label:
            p.setFont("Helvetica-Bold", 8)
            p.drawString(300, y - 10, x2_label)
            p.setFont("Helvetica", 8)
            p.drawString(400, y - 10, str(x2_val))
        y -= 13
    y -= 3
    hline(y)

    # Table header
    COL_X = [30, 55, 340, 410, 450, 510]
    COL_W = [25, 285, 70, 40, 60, 55]
    CTR   = [COL_X[i] + COL_W[i]/2 for i in range(5)] + [COL_X[5] + (width - 30 - COL_X[5])/2]
    HDR_H = 26
    p.setFillColor(colors.HexColor("#1a2e4a"))
    p.rect(30, y - HDR_H, width - 60, HDR_H, fill=1, stroke=0)
    p.setStrokeColor(colors.white)
    p.setLineWidth(0.4)
    for cx in COL_X[1:]:
        p.line(cx, y, cx, y - HDR_H)
    p.setFillColor(colors.white)
    p.setFont("Helvetica-Bold", 7.5)
    for i, (l1, l2) in enumerate([
        ("S","No."), ("DESCRIPTION OF COURSE",""), ("HSN Code",""),
        ("Qty",""), ("Rate","(Rs)"), ("Taxable Amount","(Rs)"),
    ]):
        if l2:
            p.drawCentredString(CTR[i], y - 10, l1)
            p.drawCentredString(CTR[i], y - 19, l2)
        else:
            p.drawCentredString(CTR[i], y - 15, l1)
    y -= HDR_H

    # Data row
    ROW_H = 22
    p.setFillColor(colors.black)
    p.setFont("Helvetica", 8)
    p.setStrokeColor(colors.black)
    p.setLineWidth(0.3)
    for cx in COL_X[1:]:
        p.line(cx, y, cx, y - ROW_H)
    p.drawCentredString(CTR[0], y - 14, "1")
    course_name = str(getattr(student, 'course', None) or "Course")
    if len(course_name) > 55:
        course_name = course_name[:52] + "..."
    p.drawString(COL_X[1] + 4, y - 14, course_name)
    p.drawCentredString(CTR[2], y - 14, "999999")
    p.drawCentredString(CTR[3], y - 14, "1")
    p.drawCentredString(CTR[4], y - 14, f"{taxable:,.2f}")
    p.drawCentredString(CTR[5], y - 14, f"{taxable:,.2f}")
    y -= ROW_H

    # Blank rows
    for _ in range(16):
        for cx in COL_X[1:]:
            p.line(cx, y, cx, y - ROW_H)
        y -= ROW_H
    hline(y)

    # Tax summary
    for label, val, bold, bg in [
        ("Total Taxable Value", f"{taxable:,.2f}", True, "#1a2e4a"),
        ("Amount of IGST", "0.00%       0.00", False, None),
        ("Amount of CGST", f"9.00%       {cgst:,.2f}", False, None),
        ("Amount of SGST", f"9.00%       {sgst:,.2f}", False, None),
        ("Round Off", f"{round_off:,.2f}", False, None),
    ]:
        TH = 14
        if bg:
            p.setFillColor(colors.HexColor(bg))
            p.rect(30, y - TH, width - 60, TH, fill=1, stroke=0)
        p.setStrokeColor(colors.black)
        p.setLineWidth(0.4)
        p.rect(30, y - TH, width - 60, TH, fill=0, stroke=1)
        p.setFillColor(colors.white if bg else colors.black)
        p.setFont("Helvetica-Bold" if bold else "Helvetica", 8)
        p.drawString(36, y - 10, label)
        p.drawRightString(width - 36, y - 10, val)
        y -= TH

    # Total
    p.setFillColor(colors.HexColor("#1a2e4a"))
    p.rect(30, y - 18, width - 60, 18, fill=1, stroke=0)
    p.setFillColor(colors.white)
    p.setFont("Helvetica-Bold", 10)
    p.drawString(36, y - 13, "Total Invoice Value")
    p.drawRightString(width - 36, y - 13, f"{total_invoice:,.2f}")
    y -= 18
    hline(y)

    # Terms
    y -= 8
    p.setFillColor(colors.black)
    p.setFont("Helvetica-Bold", 7.5)
    p.drawString(36, y, "E. & O.E")
    y -= 11
    p.setFont("Helvetica-Bold", 7.5)
    p.drawString(36, y, "Declaration :-")
    p.setFont("Helvetica", 7.5)
    p.drawString(108, y, "We declare that this invoice shows the actual price of the course described and that all particulars are true and correct.")
    y -= 11
    p.setFont("Helvetica-Bold", 7.5)
    p.drawString(36, y, "Terms and Conditions")
    y -= 11
    p.setFont("Helvetica", 7.5)
    p.drawString(42, y, "1. Total Payment Due in 30 Days")
    y -= 10
    p.drawString(42, y, "2. Please include the Invoice No. on your Cheque")
    y -= 6
    hline(y)

    # Signatory
    y -= 10
    p.setFont("Helvetica-Bold", 8)
    p.setFillColor(colors.black)
    p.drawRightString(width - 36, y, "For Fast Learning Technologies Private Limited")
    y -= 40
    p.drawRightString(width - 36, y, "Authorised Signatory")

    p.save()
    buffer.seek(0)
    return buffer