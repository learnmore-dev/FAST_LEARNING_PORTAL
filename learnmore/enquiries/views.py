from decimal import Decimal
from rest_framework import generics
from django.contrib.auth.models import User, Group
from django.db.models import Q
from django.utils.timezone import now, localtime, localdate
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
import requests as http_requests
import os
from django.http import HttpResponse
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.platypus import Table, TableStyle
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
import io
import datetime  # ✅ added
from django.utils.dateparse import parse_datetime  # ✅ added
from django.utils.timezone import make_aware  # ✅ added

from .models import (
    Enquiry, EnquiryComment, CallLog, Attendance,
    Student, StudentPayment, Trainer,
    StudentTrainerAssignment, TrainerPayment, Leave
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
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth.models import User

from .models import Enquiry, Attendance
from .serializers import EnquirySerializer, AttendanceSerializer


class AttendanceView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # ✅ Sirf superuser = admin, baaki sab apna hi data dekhenge
        is_admin = request.user.is_superuser

        if is_admin:
            qs = Enquiry.objects.all().order_by("-created_at")
        else:
            qs = Enquiry.objects.filter(counsellor=request.user).order_by("-created_at")

        counselor = request.GET.get("counselor")
        course = request.GET.get("course")
        status_filter = request.GET.get("status")
        source = request.GET.get("source")
        training_mode = request.GET.get("training_mode")
        branch = request.GET.get("branch")
        city = request.GET.get("city")
        mobile = request.GET.get("mobile")
        created_start = request.GET.get("created_start")
        created_end = request.GET.get("created_end")
        followup_start = request.GET.get("followup_start")
        followup_end = request.GET.get("followup_end")

        if counselor:
            qs = qs.filter(counsellor__username=counselor)

        if course:
            qs = qs.filter(course__icontains=course)

        if status_filter:
            qs = qs.filter(status=status_filter)

        if source:
            qs = qs.filter(source=source)

        if training_mode:
            qs = qs.filter(training_mode=training_mode)

        if branch:
            qs = qs.filter(branch=branch)

        if city:
            qs = qs.filter(city__icontains=city)

        if mobile:
            qs = qs.filter(mobile__icontains=mobile)

        if created_start and created_end:
            qs = qs.filter(created_at__date__range=[created_start, created_end])

        if followup_start and followup_end:
            qs = qs.filter(next_followup__range=[followup_start, followup_end])

        page = int(request.GET.get("page", 1))
        page_size = int(request.GET.get("page_size", 10))
        total = qs.count()
        start = (page - 1) * page_size
        end = start + page_size

        # ✅ Admin = sabke counselors, baaki = sirf apna naam
        if is_admin:
            counselors = list(User.objects.all().values_list("username", flat=True))
        else:
            counselors = [request.user.username]

        return Response({
            "results": EnquirySerializer(qs[start:end], many=True).data,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
            "counselors": counselors,
            "courses": list(
                Enquiry.objects.exclude(course="").values_list("course", flat=True).distinct()
            ),
            "cities": list(
                Enquiry.objects.exclude(city="").values_list("city", flat=True).distinct()
            ),
        })

    def post(self, request):
        action = request.data.get("action")

        if action not in ["IN", "OUT"]:
            return Response(
                {"error": "action must be IN or OUT"},
                status=status.HTTP_400_BAD_REQUEST
            )

        attendance = Attendance.objects.create(
            user=request.user,
            action=action
        )

        return Response(
            AttendanceSerializer(attendance).data,
            status=status.HTTP_201_CREATED
        )

class AdminAttendanceView(APIView):
    permission_classes = [IsAuthenticated, IsAdminUser]

    def get(self, request):
        user_id = request.query_params.get('user_id')
        month = request.query_params.get('month')
        qs = Attendance.objects.all().order_by('created_at')
        if user_id: qs = qs.filter(user_id=user_id)
        if month:
            year, m = month.split('-')
            qs = qs.filter(created_at__year=year, created_at__month=m)
        return Response(AttendanceSerializer(qs, many=True).data)


# ============================================================
# ENQUIRIES
# ============================================================
class EnquiryListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        is_admin = request.user.is_superuser or request.user.is_staff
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
        if status_filter: qs = qs.filter(status=status_filter)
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
        is_admin = request.user.is_superuser or request.user.is_staff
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
        data = request.data.copy()
        data["source"] = "QR Code"
        serializer = EnquirySerializer(data=data)
        if serializer.is_valid():
            serializer.save()
            return Response({"message": "Enquiry submitted successfully."}, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ============================================================
# CALL LOG — updated version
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
class StudentListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = Student.objects.all().order_by("-created_at")
        mobile = request.GET.get("mobile")
        if mobile: qs = qs.filter(mobile__icontains=mobile)
        search = request.GET.get("search")
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(mobile__icontains=search) | Q(student_id__icontains=search))
        page = int(request.GET.get("page", 1))
        page_size = int(request.GET.get("page_size", 10))
        total = qs.count()
        start = (page - 1) * page_size
        end = start + page_size
        return Response({
            "results": StudentSerializer(qs[start:end], many=True).data,
            "total": total, "page": page, "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        })

    def post(self, request):
        serializer = StudentSerializer(data=request.data)
        if serializer.is_valid():
            student = serializer.save()
            paid_fee = Decimal(str(request.data.get("paid_fee", 0) or 0))
            if paid_fee > 0:
                StudentPayment.objects.create(student=student, amount=paid_fee, payment_mode=request.data.get("payment_mode", "Cash"))
            trainer_id = request.data.get("trainer")
            if trainer_id:
                try:
                    trainer = Trainer.objects.get(pk=trainer_id)
                    StudentTrainerAssignment.objects.create(
                        student=student, trainer=trainer, topic=student.course,
                        start_date=student.joining_date, payment_amount=Decimal("0.00"), payment_status="pending"
                    )
                except Trainer.DoesNotExist:
                    pass
            return Response(StudentSerializer(student).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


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
class LeaveApplyView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        is_admin = request.user.is_superuser or request.user.is_staff
        show_all = request.GET.get('all') == 'true'
        if is_admin and show_all:
            leaves = Leave.objects.all().order_by('-created_at')
        else:
            leaves = Leave.objects.filter(user=request.user).order_by('-created_at')
        return Response(LeaveSerializer(leaves, many=True).data)

    def post(self, request):
        serializer = LeaveSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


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
# ✅ DASHBOARD ALERTS — Followups + Fee Due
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
# ✅ WHATSAPP SEND — Meta WhatsApp Business API
# ============================================================
class WhatsAppSendView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        phone    = request.data.get("phone", "")
        name     = request.data.get("name", "")
        msg_type = request.data.get("type")
        extra    = request.data.get("extra", {})

        if not phone or not msg_type:
            return Response({"error": "phone aur type required hai"}, status=status.HTTP_400_BAD_REQUEST)

        phone_clean = ''.join(filter(str.isdigit, phone))
        if len(phone_clean) == 10:
            phone_clean = "91" + phone_clean

        if msg_type == "followup":
            message = (
                f"Namaste {name}!\n\n"
                f"Aapka Learnmore Technologies mein aaj follow-up scheduled hai.\n"
                f"Kripya humse sampark karein.\n\n"
                f"— Learnmore Technologies Team"
            )
        elif msg_type == "fee_due":
            pending = extra.get("pending_fee", "")
            course  = extra.get("course", "")
            message = (
                f"Namaste {name}!\n\n"
                f"Aapke {course} course ki fee reminder:\n"
                f"Pending Amount: Rs. {pending}\n\n"
                f"Kripya jald fee jama karein.\n\n"
                f"— Learnmore Technologies Team"
            )
        else:
            return Response({"error": "type followup ya fee_due hona chahiye"}, status=status.HTTP_400_BAD_REQUEST)

        phone_number_id = os.environ.get("WHATSAPP_PHONE_NUMBER_ID", "")
        access_token    = os.environ.get("WHATSAPP_ACCESS_TOKEN", "")

        if not phone_number_id or not access_token:
            return Response(
                {"error": "WhatsApp credentials missing — .env mein WHATSAPP_PHONE_NUMBER_ID aur WHATSAPP_ACCESS_TOKEN set karo"},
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
# ✅ MYOPERATOR WEBHOOK — for receiving call logs automatically
# ============================================================
# Server pe SSH karein
class MyOperatorWebhookView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        import json

        # ✅ MyOperator POST body mein 'myoperator' key ke andar data bhejta hai
        raw = request.data.get("myoperator") or request.POST.get("myoperator")
        
        if raw:
            try:
                data = json.loads(raw) if isinstance(raw, str) else raw
            except Exception:
                data = request.data
        else:
            data = request.data  # fallback — direct JSON

        # ✅ MyOperator fields map karo
        caller_number   = data.get("clid_raw") or data.get("clid") or data.get("caller_number", "")
        receiver_number = data.get("rdnis") or data.get("receiver_number", "")
        
        # event: 1=incoming, 2=outgoing
        event = data.get("event")
        if str(event) == "1":
            call_type = "incoming"
        elif str(event) == "2":
            call_type = "outgoing"
        else:
            call_type = data.get("call_type", "unknown")

        # call_state: 2=call finished
        call_state      = data.get("call_state")
        start_time_str  = data.get("created") or data.get("start_time", "")
        recording_url   = data.get("recording_url", "")
        duration        = int(data.get("duration", 0) or 0)

        if not caller_number:
            return Response({"error": "caller_number required"}, status=status.HTTP_400_BAD_REQUEST)

        call_date = localdate()
        call_time = localtime().time()

        if start_time_str:
            try:
                dt = parse_datetime(start_time_str)
                if dt is None:
                    dt = datetime.datetime.strptime(start_time_str, "%Y-%m-%d %H:%M:%S")
                    dt = make_aware(dt)
                call_date = dt.date()
                call_time = dt.time()
            except Exception:
                pass

        call_log = CallLog.objects.create(
            phone_id        = data.get("company_id", receiver_number or ""),
            caller_number   = caller_number,
            call_date       = call_date,
            call_time       = call_time,
            receiver_number = receiver_number,
            call_type       = call_type,
            duration        = duration,
            recording_url   = recording_url or None,
        )

        return Response({"message": "Call log saved", "id": call_log.id}, status=status.HTTP_201_CREATED)

        # ============================================================
# ✅ FEE RECEIPT PDF
# ============================================================
# ============================================================
# ✅ FEE RECEIPT PDF — Duplicate Copy Style
# ============================================================
# ============================================================
# ✅ FEE RECEIPT PDF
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

        # ── Amount in Words ──────────────────────────────────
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

        # ── Header ──────────────────────────────────────────
        p.setFillColor(colors.HexColor("#4f5d75"))
        p.rect(0, height - 80, width, 80, fill=1, stroke=0)

        p.setFillColor(colors.white)
        p.setFont("Helvetica-Bold", 20)
        p.drawCentredString(width / 2, height - 38, "LEARNMORE TECHNOLOGIES")
        p.setFont("Helvetica", 10)
        p.drawCentredString(width / 2, height - 52,
            "No. 5/3, 3rd Floor, Kundalahalli Gate, Varthur Rd, Bengaluru - 560066")
        p.drawCentredString(width / 2, height - 64, "Mob: 90365 24555  |  www.learnmoretechnologies.in")

        # ── Fee Receipt Title ────────────────────────────────
        p.setFillColor(colors.HexColor("#4f5d75"))
        p.roundRect(width/2 - 55, height - 100, 110, 22, 4, fill=1, stroke=0)
        p.setFillColor(colors.white)
        p.setFont("Helvetica-Bold", 11)
        p.drawCentredString(width / 2, height - 93, "FEE RECEIPT")

        # ── Receipt Meta ─────────────────────────────────────
        receipt_no = f"LMT-{student.student_id}-{localdate().strftime('%Y%m%d')}"
        pay_date   = (localtime(last_payment.created_at).strftime("%d %b %Y")
                      if last_payment else localdate().strftime("%d %b %Y"))
        pay_mode   = last_payment.payment_mode if last_payment else "Cash"

        p.setFillColor(colors.black)
        p.setFont("Helvetica", 10)
        p.drawString(50, height - 120, f"Receipt No : {receipt_no}")
        p.drawRightString(width - 50, height - 120, f"Date : {pay_date}")

        # ── Divider ──────────────────────────────────────────
        p.setStrokeColor(colors.HexColor("#4f5d75"))
        p.setLineWidth(1.5)
        p.line(50, height - 128, width - 50, height - 128)

        # ── Student Information ───────────────────────────────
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

        # ── Fee Summary Table ─────────────────────────────────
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

        # ── Amount in Words ───────────────────────────────────
        p.setFont("Helvetica-Bold", 9)
        p.setFillColor(colors.HexColor("#333333"))
        p.drawString(50, y, f"Amount Paid in Words:  {amount_words(last_paid)} Rupees Only")
        y -= 25

        # ── Payment History ───────────────────────────────────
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

        # ── Terms & Conditions ────────────────────────────────
        p.setFont("Helvetica-Bold", 9)
        p.setFillColor(colors.HexColor("#333333"))
        p.drawString(50, y, "Terms & Conditions:")
        y -= 14
        terms = [
            "1. The amount paid once is non-refundable.",
            "2. The student should strictly adhere to the batch / schedule timings specified by the centre.",
            "3. Student is expected to produce this receipt at the time of collecting the course completion certificate.",
            "4. Learnmore Technologies reserves the right to change batch timings with prior notice.",
        ]
        p.setFont("Helvetica", 8)
        p.setFillColor(colors.HexColor("#555555"))
        for line in terms:
            p.drawString(55, y, line)
            y -= 13

        # ── Signature Block ───────────────────────────────────
        y -= 15
        p.setStrokeColor(colors.HexColor("#999999"))
        p.setLineWidth(0.8)
        p.line(width - 220, y, width - 50, y)
        p.setFont("Helvetica-Bold", 9)
        p.setFillColor(colors.black)
        p.drawCentredString(width - 135, y - 12, "Authorised Signatory")
        p.setFont("Helvetica", 7.5)
        p.setFillColor(colors.HexColor("#777777"))
        p.drawCentredString(width - 135, y - 24, "Learnmore Technologies Pvt. Ltd.")

        # ── Footer ────────────────────────────────────────────
        p.setFillColor(colors.HexColor("#4f5d75"))
        p.rect(0, 0, width, 38, fill=1, stroke=0)
        p.setFillColor(colors.white)
        p.setFont("Helvetica-Bold", 9)
        p.drawCentredString(width / 2, 23,
            "This is a digitally generated receipt. Physical signature is not required.")
        p.setFont("Helvetica", 8)
        p.drawCentredString(width / 2, 11,
            "Learnmore Technologies Pvt. Ltd.  |  www.learnmoretechnologies.in  |  Mob: 90365 24555")

        p.save()
        buffer.seek(0)
        response = HttpResponse(buffer, content_type="application/pdf")
        response["Content-Disposition"] = (
            f'attachment; filename="fee_receipt_{student.student_id}.pdf"'
        )
        return response
# ============================================================
# ✅ CERTIFICATE GENERATOR PDF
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

        # ── Gold Border ──────────────────────────────────────
        p.setStrokeColor(colors.HexColor("#c9a84c"))
        p.setLineWidth(8)
        p.rect(20, 20, PAGE_W - 40, PAGE_H - 40, fill=0, stroke=1)
        p.setLineWidth(2)
        p.rect(30, 30, PAGE_W - 60, PAGE_H - 60, fill=0, stroke=1)

        # ── Organisation Name ─────────────────────────────────
        p.setFillColor(colors.HexColor("#4f5d75"))
        p.setFont("Helvetica-Bold", 28)
        p.drawCentredString(PAGE_W / 2, PAGE_H - 90, "LEARNMORE TECHNOLOGIES")

        # ── Certificate Title ─────────────────────────────────
        p.setFillColor(colors.HexColor("#c9a84c"))
        p.setFont("Helvetica-Bold", 22)
        p.drawCentredString(PAGE_W / 2, PAGE_H - 130, "CERTIFICATE OF COMPLETION")

        # ── Divider Lines ─────────────────────────────────────
        p.setStrokeColor(colors.HexColor("#c9a84c"))
        p.setLineWidth(1.5)
        p.line(100, PAGE_H - 145, PAGE_W - 100, PAGE_H - 145)
        p.line(100, PAGE_H - 150, PAGE_W - 100, PAGE_H - 150)

        # ── Body Text ─────────────────────────────────────────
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

        # ── Footer Signatures ─────────────────────────────────
        sig_y = 70
        p.setFont("Helvetica-Bold", 11)
        p.setFillColor(colors.HexColor("#4f5d75"))

        # Left signature
        p.setStrokeColor(colors.HexColor("#4f5d75"))
        p.setLineWidth(1)
        p.line(80, sig_y + 18, 230, sig_y + 18)
        p.drawCentredString(155, sig_y, "Director")
        p.setFont("Helvetica", 9)
        p.drawCentredString(155, sig_y - 14, "Learnmore Technologies")

        # Right signature
        p.setFont("Helvetica-Bold", 11)
        p.line(PAGE_W - 230, sig_y + 18, PAGE_W - 80, sig_y + 18)
        p.drawCentredString(PAGE_W - 155, sig_y, "Training Head")
        p.setFont("Helvetica", 9)
        p.drawCentredString(PAGE_W - 155, sig_y - 14, "Learnmore Technologies")

        # ── Cert ID watermark ──────────────────────────────────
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
# ✅ STUDENT LIST EXCEL EXPORT
# ============================================================
class StudentListExcelView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        students = Student.objects.all().order_by("-created_at")

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Students"

        # ── Styles ────────────────────────────────────────────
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

        # ── Header Row ────────────────────────────────────────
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

        # ── Data Rows ─────────────────────────────────────────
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

        # ── Summary Row ───────────────────────────────────────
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

        # ── Freeze header ─────────────────────────────────────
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
