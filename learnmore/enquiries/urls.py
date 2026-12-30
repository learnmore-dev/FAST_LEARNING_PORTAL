from django.urls import path
from . import views
from .views import (
    MyOperatorWebhookView,
    StudentInstallmentView,
    SendInstallmentRemindersView,
    TaxInvoiceView,
    AdminAttendanceExcelView,
    EnrollmentStatsView,
    BulkInvoiceDownloadView,
    StudentPaymentUpdateView,

)

urlpatterns = [
    # Auth
    path("me/", views.MeView.as_view(), name="me"),

    # Users
    path("users/", views.UserListCreateView.as_view(), name="user_list_create"),
    path("users/<int:pk>/", views.UserDetailView.as_view(), name="user_detail"),

    # Groups
    path("groups/", views.GroupListCreateView.as_view(), name="group_list"),
    path("groups/<int:pk>/", views.GroupDetailView.as_view(), name="group_detail"),

    # Attendance
    path("attendance/", views.AttendanceView.as_view(), name="attendance"),
    path("attendance/admin/", views.AdminAttendanceView.as_view(), name="admin_attendance"),
    path("attendance/export-excel/", AdminAttendanceExcelView.as_view(), name="admin-attendance-excel"),

    # Leave
    path("leave/balance/", views.LeaveBalanceView.as_view(), name="leave-balance"),
    path("leave/<int:pk>/action/", views.LeaveActionView.as_view(), name="leave-action"),
    path("leave/", views.LeaveApplyView.as_view(), name="leave-apply"),

    # Enquiries
    path("enquiries/", views.EnquiryListCreateView.as_view(), name="enquiry_list_create"),
    path("enquiries/bulk-status/", views.EnquiryBulkStatusView.as_view(), name="enquiry_bulk_status"),
    path("enquiries/<int:pk>/", views.EnquiryDetailView.as_view(), name="enquiry_detail"),
    path("enquiries/<int:pk>/comments/", views.EnquiryCommentCreateView.as_view(), name="enquiry_comments"),
    path("enquiries/public/", views.PublicEnquiryCreateView.as_view(), name="enquiry_public"),

    # Call Logs
    path("call-logs/", views.CallLogListCreateView.as_view(), name="call_logs"),

    # Webhook
    path("webhook/myoperator/", MyOperatorWebhookView.as_view(), name="myoperator-webhook"),

    # ── STUDENTS ── (export PEHLE, phir <int:pk> wale)
    path("students/", views.StudentListCreateView.as_view(), name="student_list_create"),
    path("students/export/", views.StudentListExcelView.as_view(), name="student_export"),

    # student_id based installments
    path("students/<int:student_id>/installments/", StudentInstallmentView.as_view(), name="student-installments"),

    # pk based student routes
    path("students/<int:pk>/", views.StudentDetailView.as_view(), name="student_detail"),
    path("students/<int:pk>/payments/", views.StudentPaymentCreateView.as_view(), name="student_payments"),
    path("students/<int:pk>/complete/", views.StudentCourseCompleteView.as_view(), name="student_course_complete"),
    path("students/<int:pk>/assign-trainer/", views.AssignTrainerView.as_view(), name="assign_trainer"),
    path("students/<int:pk>/fee-receipt/", views.FeeReceiptPDFView.as_view(), name="fee_receipt"),
    path("students/<int:pk>/certificate/", views.CertificateGeneratorView.as_view(), name="certificate"),
    path("students/<int:pk>/invoice/", TaxInvoiceView.as_view(), name="student-invoice"),

    # Trainers
    path("trainers/", views.TrainerListCreateView.as_view(), name="trainer_list_create"),
    path("trainers/<int:pk>/", views.TrainerDetailView.as_view(), name="trainer_detail"),

    # Trainer Assignments
    path("trainer-assignments/<int:pk>/payments/", views.TrainerAssignmentPaymentView.as_view(), name="trainer_assignment_payment"),
    path("trainer-assignments/<int:pk>/update/", views.TrainerAssignmentUpdateView.as_view(), name="trainer_assignment_update"),

    # Dashboard
    path("dashboard/alerts/", views.DashboardAlertsView.as_view(), name="dashboard_alerts"),

    # Installment Reminders
    path("installments/send-reminders/", SendInstallmentRemindersView.as_view(), name="send-installment-reminders"),
    path("enrollments/stats/", views.EnrollmentStatsView.as_view(), name="enrollment-stats"),
    path("invoices/bulk-download/", BulkInvoiceDownloadView.as_view(), name="bulk-invoice-download"),
    path('payments/<int:pk>/', StudentPaymentUpdateView.as_view(), name='payment-update'),
]