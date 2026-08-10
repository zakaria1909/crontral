from django.conf import settings
from django.core.mail import send_mail

from .models import EmailVerificationCode


def create_and_send_verification_code(user):
    """Buat kode OTP baru untuk user dan kirim ke emailnya."""
    verification = EmailVerificationCode.objects.create(user=user)

    send_mail(
        subject='Kode Verifikasi Crontral',
        message=(
            f'Halo {user.username},\n\n'
            f'Kode verifikasi email kamu: {verification.code}\n'
            f'Kode berlaku selama {settings.EMAIL_VERIFICATION_CODE_TTL_MINUTES} menit.\n\n'
            'Kalau kamu tidak merasa mendaftar di Crontral, abaikan email ini.'
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )
    return verification
