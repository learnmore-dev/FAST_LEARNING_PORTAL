# enquiries/tasks.py
from celery import shared_task
from django.utils.timezone import localdate
import logging
from django.core.mail import send_mail
from django.conf import settings
import requests

logger = logging.getLogger(__name__)

# ============================================================
# PENDING FEE REMINDER FUNCTIONS
# ============================================================

def _send_pending_fee_email(student):
    """Email for pending fee students"""
    if not student.email:
        return False
    
    subject = f"⚠️ Fee Payment Reminder - {student.name} | Learnmore Technologies"
    
    message = f"""
Dear {student.name},

We hope you are learning well at Learnmore Technologies.

This is an automated reminder regarding your pending course fee.

📊 *Fee Summary for {student.course}:*
━━━━━━━━━━━━━━━━━━━━━━━
💰 Total Fee:      Rs. {student.total_fee}
✓ Paid Amount:    Rs. {student.paid_fee}
⚠️ Pending Amount:  Rs. {student.pending_fee}
━━━━━━━━━━━━━━━━━━━━━━━

Please clear your pending fee at the earliest to continue uninterrupted learning.

📞 For any queries, contact us at 90365 24555

Thank you,
Learnmore Technologies Team
    """.strip()
    
    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[student.email],
            fail_silently=False,
        )
        return True
    except Exception as e:
        logger.error(f"Email failed for {student.name}: {e}")
        return False

def _send_pending_fee_whatsapp(student):
    """WhatsApp for pending fee students"""
    if not student.mobile:
        return False
    
    api_key = settings.MYOPERATOR_WHATSAPP_API_KEY
    company_id = settings.MYOPERATOR_COMPANY_ID
    
    # Clean phone number
    phone_clean = ''.join(filter(str.isdigit, student.mobile))
    if len(phone_clean) == 10:
        phone = "91" + phone_clean
    else:
        phone = phone_clean
    
    message = f"""📢 *Fee Payment Reminder* - Learnmore Technologies

Dear {student.name},

Your pending course fee needs attention:

📚 *Course:* {student.course}
⚠️ *Pending Amount:* Rs. {student.pending_fee}
💰 *Total Fee:* Rs. {student.total_fee}
✓ *Paid:* Rs. {student.paid_fee}

Please clear your dues at the earliest.

For payment assistance, contact: 90365 24555

Thank you,
Learnmore Technologies Team"""
    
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
        logger.error(f"WhatsApp failed for {student.name}: {e}")
        return False

def _send_installment_email(student, installment):
    """Email for installment reminder"""
    if not student.email:
        return False
    
    subject = f"📅 Installment Due Reminder - {student.name} | Learnmore Technologies"
    
    message = f"""
Dear {student.name},

This is a reminder that your course fee installment is due.

📌 *Installment Details:*
━━━━━━━━━━━━━━━━━━━━━━━
📆 Installment: {installment.installment_number}
💰 Amount: Rs. {installment.amount}
📅 Due Date: {installment.due_date.strftime('%d %B %Y')}
━━━━━━━━━━━━━━━━━━━━━━━

Please make the payment at your earliest convenience.

If you have already made the payment, please ignore this message.

📞 For queries: 90365 24555

Thank you,
Learnmore Technologies Team
    """.strip()
    
    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[student.email],
            fail_silently=False,
        )
        return True
    except Exception as e:
        logger.error(f"Email failed for {student.name}: {e}")
        return False

def _send_installment_whatsapp(student, installment):
    """WhatsApp for installment reminder"""
    if not student.mobile:
        return False
    
    api_key = settings.MYOPERATOR_WHATSAPP_API_KEY
    company_id = settings.MYOPERATOR_COMPANY_ID
    
    # Clean phone number
    phone_clean = ''.join(filter(str.isdigit, student.mobile))
    if len(phone_clean) == 10:
        phone = "91" + phone_clean
    else:
        phone = phone_clean
    
    message = f"""📢 *Learnmore Technologies* - Fee Reminder

Dear {student.name},

This is a reminder that your installment is due:

📌 *Installment:* {installment.installment_number}
💰 *Amount:* Rs. {installment.amount}
📅 *Due Date:* {installment.due_date.strftime('%d %B %Y')}

Please make the payment at your earliest convenience.

For any queries, contact us at 90365 24555

Thank you,
Learnmore Technologies Team"""
    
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
        logger.error(f"WhatsApp failed for {student.name}: {e}")
        return False

def _send_pending_fee_reminders():
    """Send reminders to all students with pending fee"""
    from enquiries.models import Student
    
    today = localdate()
    
    # ✅ FIXED: pending_fee is a property, not a database field
    # Isliye pehle saare active students lo, phir manually filter karo
    all_students = Student.objects.filter(active=True)
    
    students = []
    for student in all_students:
        if student.pending_fee > 0 and student.course_status in ['in_progress', 'pending']:
            students.append(student)
    
    count = 0
    for student in students:
        email_sent = False
        whatsapp_sent = False
        
        # Send email
        if student.email:
            email_sent = _send_pending_fee_email(student)
        
        # Send WhatsApp
        if student.mobile:
            whatsapp_sent = _send_pending_fee_whatsapp(student)
        
        if email_sent or whatsapp_sent:
            count += 1
            logger.info(f"✅ Pending fee reminder sent to {student.name}")
    
    logger.info(f"📊 Total pending fee reminders: {count} on {today}")
    return count
    
def _send_installment_reminders(target_date):
    """Send reminders for due installments"""
    from enquiries.models import StudentInstallment
    
    installments = StudentInstallment.objects.filter(
        due_date__lte=target_date,
        status="pending",
    ).select_related("student")
    
    count = 0
    for inst in installments:
        student = inst.student
        
        email_sent = False
        whatsapp_sent = False
        
        # Send email
        if student.email:
            email_sent = _send_installment_email(student, inst)
        
        # Send WhatsApp
        if student.mobile:
            whatsapp_sent = _send_installment_whatsapp(student, inst)
        
        if email_sent or whatsapp_sent:
            count += 1
            logger.info(f"✅ Installment reminder sent to {student.name} for installment {inst.installment_number}")
    
    logger.info(f"📊 Total installment reminders: {count} on {target_date}")
    return count

# ============================================================
# CELERY TASKS
# ============================================================

@shared_task
def send_daily_installment_reminders():
    """
    Send reminders for due installments ONLY
    Runs daily at 8 AM
    """
    today = localdate()
    count = _send_installment_reminders(today)
    return f"{count} installment reminders sent"

@shared_task
def send_daily_pending_fee_reminders():
    """
    Send reminders for students with pending fee (non-installment)
    Runs daily at 9 AM
    """
    count = _send_pending_fee_reminders()
    return f"{count} pending fee reminders sent"

@shared_task
def send_all_reminders():
    """
    Send BOTH types of reminders together
    Runs daily at 8:30 AM
    """
    today = localdate()
    installment_count = _send_installment_reminders(today)
    pending_count = _send_pending_fee_reminders()
    total = installment_count + pending_count
    return f"Total {total} reminders sent ({installment_count} installments + {pending_count} pending fee)"