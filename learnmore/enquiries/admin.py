# admin.py
from django import forms
from django.contrib import admin
from django.contrib.auth.models import User
from django.contrib.auth.admin import UserAdmin

class CustomUserCreationForm(forms.ModelForm):
    password1 = forms.CharField(label='Password', widget=forms.PasswordInput)
    password2 = forms.CharField(label='Confirm Password', widget=forms.PasswordInput)
    role = forms.ChoiceField(
        choices=[
            ('intern', 'Intern'),
            ('manager', 'Manager'),
            ('admin', 'Admin'),
        ],
        initial='intern',
        help_text='Admin = full access | Manager = no Master menu | Intern = limited access'
    )

    class Meta:
        model = User
        fields = ('username', 'role', 'password1', 'password2')

    def clean_password2(self):
        p1 = self.cleaned_data.get('password1')
        p2 = self.cleaned_data.get('password2')
        if p1 and p2 and p1 != p2:
            raise forms.ValidationError("Passwords don't match.")
        return p2

    def save(self, commit=True):
        user = super().save(commit=False)
        user.set_password(self.cleaned_data['password1'])

        role = self.cleaned_data.get('role')
        if role == 'admin':
            user.is_superuser = True
            user.is_staff = True
        elif role == 'manager':
            user.is_superuser = False
            user.is_staff = True
        else:  # intern
            user.is_superuser = False
            user.is_staff = False

        if commit:
            user.save()
        return user


class CustomUserChangeForm(forms.ModelForm):
    role = forms.ChoiceField(
        choices=[
            ('intern', 'Intern'),
            ('manager', 'Manager'),
            ('admin', 'Admin'),
        ],
        help_text='Admin = full access | Manager = no Master menu | Intern = limited access'
    )

    class Meta:
        model = User
        fields = ('username', 'email', 'role', 'is_active')

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Edit form khulte waqt current role auto-select ho
        if self.instance and self.instance.pk:
            if self.instance.is_superuser:
                self.fields['role'].initial = 'admin'
            elif self.instance.is_staff:
                self.fields['role'].initial = 'manager'
            else:
                self.fields['role'].initial = 'intern'

    def save(self, commit=True):
        user = super().save(commit=False)

        role = self.cleaned_data.get('role')
        if role == 'admin':
            user.is_superuser = True
            user.is_staff = True
        elif role == 'manager':
            user.is_superuser = False
            user.is_staff = True
        else:
            user.is_superuser = False
            user.is_staff = False

        if commit:
            user.save()
        return user


class CustomUserAdmin(UserAdmin):
    add_form = CustomUserCreationForm
    form = CustomUserChangeForm

    # User create karte waqt jo fields dikhenge
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('username', 'role', 'password1', 'password2', 'is_active'),
        }),
    )

    # User list mein columns
    list_display = ('username', 'email', 'get_role', 'is_active', 'date_joined')
    list_filter = ('is_active', 'is_staff', 'is_superuser')

    # User edit karte waqt jo fields dikhenge
    fieldsets = (
        (None,          {'fields': ('username', 'password')}),
        ('Info',        {'fields': ('email', 'first_name', 'last_name')}),
        ('Role',        {'fields': ('role',)}),
        ('Status',      {'fields': ('is_active',)}),
        ('Dates',       {'fields': ('last_login', 'date_joined')}),
    )

    @admin.display(description='Role')
    def get_role(self, obj):
        if obj.is_superuser:
            return '🔴 Admin'
        elif obj.is_staff:
            return '🟡 Manager'
        return '🟢 Intern'


# Default UserAdmin hata ke CustomUserAdmin lagao
admin.site.unregister(User)
admin.site.register(User, CustomUserAdmin)


from django.contrib import admin
from django.utils.html import format_html
from django.urls import reverse
from django.db.models import Sum
from .models import (
    Enquiry, EnquiryComment, Attendance, CallLog, Trainer, Student,
    StudentPayment, StudentTrainerAssignment, TrainerPayment, Leave,
    StudentInstallment
)


# ================= ENQUIRY ADMIN =================
class EnquiryCommentInline(admin.TabularInline):
    model = EnquiryComment
    extra = 1
    fields = ('counsellor', 'comment', 'created_at')
    readonly_fields = ('created_at',)


@admin.register(Enquiry)
class EnquiryAdmin(admin.ModelAdmin):
    list_display = ('name', 'mobile', 'course', 'status', 'counsellor', 'next_followup', 'created_at')
    list_filter = ('status', 'course', 'source', 'training_mode', 'branch', 'city', 'created_at')
    search_fields = ('name', 'mobile', 'email', 'course')
    readonly_fields = ('created_at',)
    inlines = [EnquiryCommentInline]
    
    fieldsets = (
        ('Personal Information', {
            'fields': ('name', 'mobile', 'email')
        }),
        ('Course Details', {
            'fields': ('course', 'training_mode', 'branch', 'city')
        }),
        ('Enquiry Status', {
            'fields': ('status', 'source', 'counsellor', 'next_followup')
        }),
        ('System Fields', {
            'fields': ('created_at',),
            'classes': ('collapse',)
        }),
    )
    
    actions = ['mark_as_followed_up']
    
    def mark_as_followed_up(self, request, queryset):
        queryset.update(status='followed_up')
    mark_as_followed_up.short_description = "Mark selected enquiries as followed up"


@admin.register(EnquiryComment)
class EnquiryCommentAdmin(admin.ModelAdmin):
    list_display = ('enquiry', 'counsellor', 'comment_preview', 'created_at')
    list_filter = ('counsellor', 'created_at')
    search_fields = ('enquiry__name', 'comment')
    readonly_fields = ('created_at',)
    
    def comment_preview(self, obj):
        return obj.comment[:50] + '...' if len(obj.comment) > 50 else obj.comment
    comment_preview.short_description = 'Comment'


# ================= ATTENDANCE ADMIN =================
@admin.register(Attendance)
class AttendanceAdmin(admin.ModelAdmin):
    list_display = ('user', 'action', 'created_at', 'date')
    list_filter = ('action', 'created_at', 'user')
    search_fields = ('user__username', 'user__first_name', 'user__last_name')
    readonly_fields = ('created_at',)
    
    def date(self, obj):
        return obj.created_at.date()
    date.short_description = 'Date'
    date.admin_order_field = 'created_at'


# ================= CALL LOG ADMIN =================
@admin.register(CallLog)
class CallLogAdmin(admin.ModelAdmin):
    list_display = ('caller_number', 'caller_name', 'call_type', 'call_date', 'call_time', 'duration_formatted', 'phone_id')
    list_filter = ('call_type', 'call_date', 'created_at')
    search_fields = ('caller_number', 'caller_name', 'receiver_number', 'phone_id')
    readonly_fields = ('created_at', 'duration_formatted')
    
    fieldsets = (
        ('Call Information', {
            'fields': ('phone_id', 'call_type', 'duration', 'recording_url')
        }),
        ('Participants', {
            'fields': ('caller_number', 'caller_name', 'receiver_number')
        }),
        ('Timing', {
            'fields': ('call_date', 'call_time', 'start_time', 'end_time')
        }),
        ('System Fields', {
            'fields': ('created_at',),
            'classes': ('collapse',)
        }),
    )


# ================= TRAINER ADMIN =================
@admin.register(Trainer)
class TrainerAdmin(admin.ModelAdmin):
    list_display = ('name', 'mobile', 'email', 'occupation', 'experience', 'branch')
    list_filter = ('branch', 'training_mode', 'occupation', 'experience')
    search_fields = ('name', 'mobile', 'email', 'courses_handled')
    
    fieldsets = (
        ('Personal Information', {
            'fields': ('name', 'email', 'mobile', 'address')
        }),
        ('Professional Details', {
            'fields': ('occupation', 'experience', 'courses_handled')
        }),
        ('Availability', {
            'fields': ('batch_preferred', 'branch', 'training_mode')
        }),
    )


# ================= STUDENT ADMIN =================
class StudentPaymentInline(admin.TabularInline):
    model = StudentPayment
    extra = 1
    fields = ('amount', 'payment_mode', 'created_at')
    readonly_fields = ('created_at',)


class StudentInstallmentInline(admin.TabularInline):
    model = StudentInstallment
    extra = 1
    fields = ('installment_number', 'amount', 'due_date', 'paid_date', 'status', 'reminder_sent')
    readonly_fields = ('created_at',)
    can_delete = False


class StudentTrainerAssignmentInline(admin.TabularInline):
    model = StudentTrainerAssignment
    extra = 1
    fields = ('trainer', 'topic', 'start_date', 'end_date', 'payment_status')
    readonly_fields = ('created_at',)


@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    list_display = ('student_id', 'name', 'mobile', 'course', 'branch', 'total_fee', 'paid_fee_display', 'pending_fee_display', 'active')
    list_filter = ('course', 'branch', 'training_mode', 'payment_mode', 'active', 'course_status', 'joining_date')
    search_fields = ('student_id', 'name', 'mobile', 'email')
    readonly_fields = ('student_id', 'created_at', 'paid_fee', 'pending_fee')
    inlines = [StudentPaymentInline, StudentInstallmentInline, StudentTrainerAssignmentInline]
    
    fieldsets = (
        ('Student Information', {
            'fields': ('student_id', 'name', 'mobile', 'email', 'address', 'pincode')
        }),
        ('Course Details', {
            'fields': ('course', 'trainer', 'branch', 'training_mode', 'joining_date', 'course_status')
        }),
        ('Financial Details', {
            'fields': ('total_fee', 'payment_mode', 'paid_fee', 'pending_fee')
        }),
        ('Status', {
            'fields': ('active',)
        }),
        ('System Fields', {
            'fields': ('created_at',),
            'classes': ('collapse',)
        }),
    )
    
    def paid_fee_display(self, obj):
        return f"₹{obj.paid_fee}"
    paid_fee_display.short_description = 'Paid Fee'
    
    def pending_fee_display(self, obj):
        pending = obj.pending_fee
        color = 'green' if pending == 0 else 'red' if pending > 0 else 'orange'
        return format_html(f'<span style="color: {color};">₹{pending}</span>')
    pending_fee_display.short_description = 'Pending Fee'
    
    actions = ['activate_students', 'deactivate_students']
    
    def activate_students(self, request, queryset):
        queryset.update(active=True)
    activate_students.short_description = "Activate selected students"
    
    def deactivate_students(self, request, queryset):
        queryset.update(active=False)
    deactivate_students.short_description = "Deactivate selected students"


@admin.register(StudentPayment)
class StudentPaymentAdmin(admin.ModelAdmin):
    list_display = ('student', 'amount', 'payment_mode', 'created_at')
    list_filter = ('payment_mode', 'created_at')
    search_fields = ('student__name', 'student__student_id')
    readonly_fields = ('created_at',)


# ================= STUDENT TRAINER ASSIGNMENT ADMIN =================
class TrainerPaymentInline(admin.TabularInline):
    model = TrainerPayment
    extra = 1
    fields = ('amount', 'payment_method', 'created_at')
    readonly_fields = ('created_at',)


@admin.register(StudentTrainerAssignment)
class StudentTrainerAssignmentAdmin(admin.ModelAdmin):
    list_display = ('student', 'trainer', 'topic', 'payment_amount', 'paid_amount', 'pending_payment_display', 'payment_status')
    list_filter = ('payment_status', 'payment_method', 'start_date', 'created_at')
    search_fields = ('student__name', 'trainer__name', 'topic')
    readonly_fields = ('created_at', 'pending_payment')
    inlines = [TrainerPaymentInline]
    
    fieldsets = (
        ('Assignment Details', {
            'fields': ('student', 'trainer', 'topic', 'start_date', 'end_date')
        }),
        ('Payment Details', {
            'fields': ('payment_amount', 'paid_amount', 'pending_payment', 'payment_status', 'payment_method', 'paid_at')
        }),
        ('System Fields', {
            'fields': ('created_at',),
            'classes': ('collapse',)
        }),
    )
    
    def pending_payment_display(self, obj):
        pending = obj.pending_payment
        color = 'green' if pending == 0 else 'red' if pending > 0 else 'orange'
        return format_html(f'<span style="color: {color};">₹{pending}</span>')
    pending_payment_display.short_description = 'Pending Payment'


@admin.register(TrainerPayment)
class TrainerPaymentAdmin(admin.ModelAdmin):
    list_display = ('assignment', 'amount', 'payment_method', 'created_at')
    list_filter = ('payment_method', 'created_at')
    search_fields = ('assignment__trainer__name', 'assignment__student__name')
    readonly_fields = ('created_at',)


# ================= LEAVE ADMIN =================
@admin.register(Leave)
class LeaveAdmin(admin.ModelAdmin):
    list_display = ('user', 'leave_type', 'from_date', 'to_date', 'duration', 'status', 'admin_remark_preview')
    list_filter = ('status', 'leave_type', 'duration', 'from_date', 'created_at')
    search_fields = ('user__username', 'user__first_name', 'user__last_name', 'reason')
    readonly_fields = ('created_at',)
    
    fieldsets = (
        ('Employee Information', {
            'fields': ('user',)
        }),
        ('Leave Details', {
            'fields': ('leave_type', 'from_date', 'to_date', 'duration', 'reason')
        }),
        ('Approval', {
            'fields': ('status', 'admin_remark')
        }),
        ('System Fields', {
            'fields': ('created_at',),
            'classes': ('collapse',)
        }),
    )
    
    def admin_remark_preview(self, obj):
        return obj.admin_remark[:50] + '...' if obj.admin_remark and len(obj.admin_remark) > 50 else obj.admin_remark or '-'
    admin_remark_preview.short_description = 'Admin Remark'
    
    actions = ['approve_leaves', 'reject_leaves']
    
    def approve_leaves(self, request, queryset):
        queryset.update(status='approved')
    approve_leaves.short_description = "Approve selected leaves"
    
    def reject_leaves(self, request, queryset):
        queryset.update(status='rejected')
    reject_leaves.short_description = "Reject selected leaves"


# ================= STUDENT INSTALLMENT ADMIN =================
@admin.register(StudentInstallment)
class StudentInstallmentAdmin(admin.ModelAdmin):
    list_display = ('student', 'installment_number', 'amount', 'due_date', 'paid_date', 'status', 'reminder_sent')
    list_filter = ('status', 'reminder_sent', 'due_date', 'created_at')
    search_fields = ('student__name', 'student__student_id')
    readonly_fields = ('created_at',)
    
    fieldsets = (
        ('Student Information', {
            'fields': ('student',)
        }),
        ('Installment Details', {
            'fields': ('installment_number', 'amount', 'due_date')
        }),
        ('Payment Status', {
            'fields': ('paid_date', 'status', 'reminder_sent')
        }),
        ('System Fields', {
            'fields': ('created_at',),
            'classes': ('collapse',)
        }),
    )
    
    actions = ['mark_as_paid', 'mark_as_overdue', 'send_reminder']
    
    def mark_as_paid(self, request, queryset):
        from django.utils.timezone import now
        queryset.update(status='paid', paid_date=now().date())
    mark_as_paid.short_description = "Mark selected installments as paid"
    
    def mark_as_overdue(self, request, queryset):
        queryset.update(status='overdue')
    mark_as_overdue.short_description = "Mark selected installments as overdue"
    
    def send_reminder(self, request, queryset):
        queryset.update(reminder_sent=True)
    send_reminder.short_description = "Mark reminder as sent"


# ================= CUSTOM ADMIN SITE CONFIGURATION =================
admin.site.site_header = "Fast Learning Administration"
admin.site.site_title = "Fast Learning Admin Portal"
admin.site.index_title = "Welcome to Fast Learning Admin Dashboard"