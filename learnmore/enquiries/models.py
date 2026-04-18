from django.db import models
from django.contrib.auth.models import User
from django.utils.timezone import now
from decimal import Decimal
from django.db.models import Sum
from django.utils import timezone


# ================= ENQUIRY =================
class Enquiry(models.Model):
    name = models.CharField(max_length=100)
    mobile = models.CharField(max_length=15)
    email = models.EmailField(blank=True)
    course = models.CharField(max_length=100)
    source = models.CharField(max_length=50)
    status = models.CharField(max_length=50)
    training_mode = models.CharField(max_length=50)
    branch = models.CharField(max_length=50)
    city = models.CharField(max_length=50)
    next_followup = models.DateField(null=True, blank=True)

    counsellor = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="assigned_enquiries"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


# ================= ENQUIRY COMMENTS =================
class EnquiryComment(models.Model):
    enquiry = models.ForeignKey(
        Enquiry,
        on_delete=models.CASCADE,
        related_name="comments"
    )
    counsellor = models.ForeignKey(User, on_delete=models.CASCADE)
    comment = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.counsellor.username}: {self.comment[:20]}"


# ================= ATTENDANCE =================
class Attendance(models.Model):
    ACTIONS = (
        ("IN", "IN"),
        ("OUT", "OUT"),
    )
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    action = models.CharField(max_length=3, choices=ACTIONS)
    created_at = models.DateTimeField(default=timezone.now)   # allows manual override


    def __str__(self):
        return f"{self.user.username} - {self.action}"


# ================= CALL LOG =================
class CallLog(models.Model):
    CALL_TYPE_CHOICES = (
        ("incoming",  "Incoming"),
        ("outgoing",  "Outgoing"),
        ("missed",    "Missed"),
        ("unknown",   "Unknown"),
    )

    # Old fields
    phone_id      = models.CharField(max_length=255)
    caller_number = models.CharField(max_length=20)
    caller_name   = models.CharField(max_length=255, blank=True, null=True)   # ✅ ADD THIS LINE

    call_date     = models.DateField()
    call_time     = models.TimeField()

    # New fields added from the enhanced version
    receiver_number = models.CharField(max_length=20, blank=True, null=True)
    call_type       = models.CharField(max_length=20, choices=CALL_TYPE_CHOICES, default="unknown")
    duration        = models.PositiveIntegerField(default=0, help_text="Duration in seconds")
    recording_url   = models.URLField(blank=True, null=True, max_length=500)
    start_time      = models.DateTimeField(blank=True, null=True)
    end_time        = models.DateTimeField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-call_date", "-call_time"]

    @property
    def duration_formatted(self):
        """Convert seconds to 'Xm Ys' format"""
        mins = self.duration // 60
        secs = self.duration % 60
        return f"{mins}m {secs}s" if mins else f"{secs}s"

    def __str__(self):
        return f"{self.caller_number} - {self.call_date} ({self.call_type})"


# ================= TRAINER =================
class Trainer(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField(blank=True, null=True)
    mobile = models.CharField(max_length=15)
    address = models.TextField(blank=True, null=True)
    occupation = models.CharField(max_length=100, blank=True, null=True)
    experience = models.PositiveIntegerField(default=0)
    batch_preferred = models.CharField(max_length=100, blank=True, null=True)
    branch = models.CharField(max_length=100, blank=True, null=True)
    training_mode = models.CharField(max_length=50, blank=True, null=True)
    courses_handled = models.CharField(max_length=200, blank=True, null=True)

    def __str__(self):
        return self.name


# ================= STUDENT =================
class Student(models.Model):
    COURSE_STATUS_CHOICES = (
        ("in_progress", "In Progress"),
        ("completed", "Completed"),
    )

    student_id = models.CharField(max_length=20, unique=True, blank=True)
    name = models.CharField(max_length=100)
    mobile = models.CharField(max_length=15)
    email = models.EmailField(null=True, blank=True)
    course = models.CharField(max_length=100)
    address = models.CharField(max_length=100)
    pincode = models.CharField(max_length=10, null=True, blank=True)
    branch = models.CharField(max_length=150)
    payment_mode = models.CharField(max_length=50)
    training_mode = models.CharField(max_length=50, null=True, blank=True)
    total_fee = models.DecimalField(max_digits=10, decimal_places=2)
    joining_date = models.DateField(default=now)
    created_at = models.DateTimeField(auto_now_add=True)
    active = models.BooleanField(default=True)

    course_status = models.CharField(
        max_length=20,
        choices=COURSE_STATUS_CHOICES,
        default="in_progress"
    )

    trainer = models.ForeignKey(
        'Trainer',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='students'
    )

    @property
    def paid_fee(self):
        total_paid = self.payments.aggregate(total=Sum('amount'))['total'] or Decimal('0.00')
        return total_paid

    @property
    def pending_fee(self):
        return self.total_fee - self.paid_fee

    def save(self, *args, **kwargs):
        if not self.student_id:
            date_str = self.joining_date.strftime("%Y%m%d")
            last_student = Student.objects.filter(
                student_id__startswith=f"LMT{date_str}"
            ).order_by("-student_id").first()
            if last_student:
                last_number = int(last_student.student_id[-3:])
                new_number = last_number + 1
            else:
                new_number = 1
            self.student_id = f"LMT{date_str}{new_number:03d}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.student_id} - {self.name}"


# ================= STUDENT PAYMENT (to institute) =================
class StudentPayment(models.Model):
    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        related_name="payments"
    )
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    payment_mode = models.CharField(max_length=50)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.student.student_id} - ₹{self.amount}"


# ================= STUDENT TRAINER ASSIGNMENT =================
class StudentTrainerAssignment(models.Model):
    PAYMENT_STATUS_CHOICES = (
        ("pending", "Pending"),
        ("completed", "Completed"),
    )

    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        related_name="trainer_assignments"
    )
    trainer = models.ForeignKey(
        Trainer,
        on_delete=models.CASCADE,
        related_name="assignments"
    )
    topic = models.CharField(max_length=100, blank=True, null=True)
    start_date = models.DateField(default=now)
    end_date = models.DateField(blank=True, null=True)

    payment_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    paid_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    payment_status = models.CharField(
        max_length=20,
        choices=PAYMENT_STATUS_CHOICES,
        default="pending"
    )
    payment_method = models.CharField(max_length=50, blank=True, null=True)
    paid_at = models.DateTimeField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def pending_payment(self):
        return self.payment_amount - self.paid_amount

    def __str__(self):
        return f"{self.student.name} → {self.trainer.name} ({self.topic or 'General'})"


# ================= TRAINER PAYMENT (transaction records) =================
class TrainerPayment(models.Model):
    assignment = models.ForeignKey(
        StudentTrainerAssignment,
        on_delete=models.CASCADE,
        related_name="payment_records"
    )
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    payment_method = models.CharField(max_length=50)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.assignment.trainer.name} - ₹{self.amount}"


# ================= LEAVE =================
class Leave(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]
    LEAVE_TYPE_CHOICES = [
        ('CL', 'Casual Leave'),
        ('SL', 'Sick Leave'),
        ('EL', 'Earned Leave'),
        ('OH', 'Optional Holiday'),
        ('MH',      'Mandatory Holiday'), 
        ('WEEKOFF', 'Week Off'), 
    ]
    DURATION_CHOICES = [
        ('FULL', 'Full Day'),
        ('HALF', 'Half Day'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='leaves')
    leave_type = models.CharField(max_length=10, choices=LEAVE_TYPE_CHOICES)
    from_date = models.DateField()
    to_date = models.DateField()
    duration = models.CharField(max_length=10, choices=DURATION_CHOICES, default='FULL')
    reason = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    admin_remark = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.leave_type} - {self.from_date} to {self.to_date} - {self.status}"



# ================= STUDENT INSTALLMENT =================
class StudentInstallment(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('paid', 'Paid'),
        ('overdue', 'Overdue'),
    ]

    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        related_name='installments'
    )
    installment_number = models.PositiveIntegerField()
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    due_date = models.DateField()
    paid_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    reminder_sent = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['installment_number']

    def __str__(self):
        return f"{self.student.name} - Installment {self.installment_number} (₹{self.amount})"