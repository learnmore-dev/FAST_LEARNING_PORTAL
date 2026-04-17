from rest_framework import serializers
from django.contrib.auth.models import User, Group
from .models import (
    Enquiry, EnquiryComment, CallLog, Attendance,
    Student, StudentPayment, Trainer,
    StudentTrainerAssignment, TrainerPayment, Leave,
    StudentInstallment   # ✅ NEW
)


# ================= AUTH =================
class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email", "is_staff", "is_superuser", "is_active"]


class GroupSerializer(serializers.ModelSerializer):
    class Meta:
        model = Group
        fields = ["id", "name"]


# ================= CREATE USER =================
class CreateUserSerializer(serializers.Serializer):
    username = serializers.CharField()
    password1 = serializers.CharField(write_only=True)
    password2 = serializers.CharField(write_only=True)
    role = serializers.ChoiceField(choices=["admin", "manager", "intern"], default="intern")
    is_active = serializers.BooleanField(default=True)
    groups = serializers.ListField(
        child=serializers.IntegerField(), required=False, default=list
    )

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("Username already exists.")
        return value

    def validate(self, data):
        if data["password1"] != data["password2"]:
            raise serializers.ValidationError({"password2": "Passwords do not match."})
        return data

    def create(self, validated_data):
        groups = validated_data.pop("groups", [])
        validated_data.pop("password2")
        password = validated_data.pop("password1")
        role = validated_data.pop("role", "intern")

        is_superuser = role == "admin"
        is_staff = role in ("admin", "manager")

        user = User.objects.create_user(
            username=validated_data["username"],
            password=password
        )
        user.is_staff = is_staff
        user.is_superuser = is_superuser
        user.is_active = validated_data.get("is_active", True)
        user.save()

        if groups:
            user.groups.set(groups)

        return user


# ================= ENQUIRY =================
class EnquiryCommentSerializer(serializers.ModelSerializer):
    counsellor_name = serializers.CharField(source="counsellor.username", read_only=True)

    class Meta:
        model = EnquiryComment
        fields = ["id", "counsellor", "counsellor_name", "comment", "created_at"]
        read_only_fields = ["id", "counsellor", "counsellor_name", "created_at"]


class EnquirySerializer(serializers.ModelSerializer):
    counsellor_name = serializers.CharField(source="counsellor.username", read_only=True)
    comments = EnquiryCommentSerializer(many=True, read_only=True)

    class Meta:
        model = Enquiry
        fields = [
            "id", "name", "mobile", "email", "course", "source", "status",
            "training_mode", "branch", "city", "next_followup",
            "counsellor", "counsellor_name", "created_at", "comments",
        ]
        read_only_fields = ["id", "created_at", "counsellor_name", "comments"]


# ================= ATTENDANCE =================
class AttendanceSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = Attendance
        fields = ["id", "user", "username", "action", "created_at"]
        read_only_fields = ["id", "user", "username", "created_at"]


# ================= CALL LOG =================
class CallLogSerializer(serializers.ModelSerializer):
    duration_formatted = serializers.CharField(read_only=True)

    class Meta:
        model = CallLog
        fields = [
            "id", "phone_id", "caller_number", "caller_name",
            "call_date", "call_time", "receiver_number",
            "call_type", "duration", "recording_url",
            "start_time", "end_time", "created_at", "duration_formatted"
        ]
        read_only_fields = ["id", "created_at"]


# ================= STUDENT PAYMENT =================
class StudentPaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentPayment
        fields = ["id", "student", "amount", "payment_mode", "created_at"]
        read_only_fields = ["id", "created_at"]


# ================= STUDENT TRAINER ASSIGNMENT =================
class StudentTrainerAssignmentSerializer(serializers.ModelSerializer):
    trainer_name = serializers.CharField(source="trainer.name", read_only=True)
    student_name = serializers.CharField(source="student.name", read_only=True)

    class Meta:
        model = StudentTrainerAssignment
        fields = [
            "id", "student", "student_name", "trainer", "trainer_name",
            "topic", "start_date", "end_date", "payment_amount", "paid_amount",
            "payment_status", "payment_method", "paid_at", "created_at"
        ]
        read_only_fields = ["id", "created_at", "paid_at"]


# ================= TRAINER PAYMENT =================
class TrainerPaymentSerializer(serializers.ModelSerializer):
    trainer_name = serializers.CharField(source="assignment.trainer.name", read_only=True)

    class Meta:
        model = TrainerPayment
        fields = ["id", "assignment", "trainer_name", "amount", "payment_method", "created_at"]
        read_only_fields = ["id", "created_at"]


# ================= TRAINER =================
class TrainerSerializer(serializers.ModelSerializer):
    assignments = StudentTrainerAssignmentSerializer(many=True, read_only=True)

    class Meta:
        model = Trainer
        fields = [
            "id", "name", "email", "mobile", "address", "occupation",
            "experience", "batch_preferred", "branch", "training_mode",
            "courses_handled", "assignments",
        ]
        read_only_fields = ["id"]


# ================= STUDENT INSTALLMENT ✅ NEW =================
class StudentInstallmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentInstallment
        fields = [
            "id", "student", "installment_number", "amount",
            "due_date", "paid_date", "status", "reminder_sent", "created_at"
        ]
        read_only_fields = ["id", "created_at", "reminder_sent"]


# ================= STUDENT =================
class StudentSerializer(serializers.ModelSerializer):
    # ✅ Existing read-only fields
    paid_fee = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    pending_fee = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    email = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    payments = StudentPaymentSerializer(many=True, read_only=True)
    trainer_assignments = StudentTrainerAssignmentSerializer(many=True, read_only=True)
    trainer_name = serializers.CharField(source="trainer.name", read_only=True)
    installments = StudentInstallmentSerializer(many=True, read_only=True)

    # ✅ NEW (frontend input fields)
    paid_fee_input = serializers.DecimalField(max_digits=10, decimal_places=2, write_only=True, required=False)
    payment_plan = serializers.CharField(write_only=True, required=False)
    installments_input = serializers.ListField(write_only=True, required=False)

    class Meta:
        model = Student
        fields = [
            "id", "student_id", "name", "mobile", "email", "address", "pincode",
            "branch", "course", "payment_mode", "training_mode",
            "total_fee", "paid_fee", "pending_fee",
            "joining_date", "created_at", "active", "payments",
            "trainer", "trainer_name", "course_status", "trainer_assignments",
            "installments",

            # ✅ new input fields
            "paid_fee_input", "payment_plan", "installments_input"
        ]

        read_only_fields = [
            "id", "student_id", "paid_fee", "pending_fee",
            "created_at", "payments", "trainer_name", "installments"
        ]

    # ✅ VALIDATION
    def validate(self, data):
        total_fee = data.get('total_fee', 0)
        paid_fee = data.get('paid_fee_input', 0)

        if paid_fee and paid_fee > total_fee:
            raise serializers.ValidationError("Paid fee cannot be greater than total fee")

        return data

    # ✅ CREATE LOGIC (MAIN MAGIC)
    def create(self, validated_data):
        installments_data = validated_data.pop('installments_input', [])
        paid_fee = validated_data.pop('paid_fee_input', 0)
        validated_data.pop('payment_plan', None)  # optional

        # ✅ Create student
        student = Student.objects.create(**validated_data)

        # ✅ Create first payment
        if paid_fee and float(paid_fee) > 0:
            StudentPayment.objects.create(
                student=student,
                amount=paid_fee,
                payment_mode=validated_data.get('payment_mode', 'Cash')
            )

        # ✅ Create installments
        for inst in installments_data:
            StudentInstallment.objects.create(
                student=student,
                installment_number=inst.get('installment_number'),
                amount=inst.get('amount'),
                due_date=inst.get('due_date')
            )

        return student
# ================= LEAVE =================
class LeaveSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = Leave
        fields = [
            "id", "user", "username", "leave_type", "from_date", "to_date",
            "duration", "reason", "status", "admin_remark", "created_at"
        ]
        read_only_fields = ["id", "user", "username", "created_at"]