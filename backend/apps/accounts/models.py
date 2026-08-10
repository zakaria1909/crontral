import random
import uuid
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone


class Organization(models.Model):
    """
    Workspace/tenant. Setiap user (admin & operator) selalu milik satu
    organization. Semua resource (server, cron job, dst) nempel ke sini
    supaya data antar organization gak pernah kecampur/kelihatan.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=150)
    slug = models.SlugField(max_length=170, unique=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'organizations'
        ordering = ['-created_at']

    def __str__(self):
        return self.name


class Role(models.TextChoices):
    """Sesuai sidebar Users > Admin / Operator / Roles."""
    ADMIN = 'admin', 'Admin'
    OPERATOR = 'operator', 'Operator'


class AuthProvider(models.TextChoices):
    LOCAL = 'local', 'Email & Password'
    GOOGLE = 'google', 'Google'


class User(AbstractUser):
    """
    Custom user model.
    - Login bisa pakai username ATAU email (lihat apps/accounts/backends.py).
    - Register lokal wajib verifikasi email sebelum bisa akses dashboard.
    - Bisa register/login via Google (auth_provider = 'google').
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)

    organization = models.ForeignKey(
        Organization, on_delete=models.CASCADE, related_name='members', null=True, blank=True,
    )
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.OPERATOR)
    auth_provider = models.CharField(max_length=20, choices=AuthProvider.choices, default=AuthProvider.LOCAL)
    google_id = models.CharField(max_length=255, unique=True, null=True, blank=True)
    avatar_url = models.URLField(null=True, blank=True)

    is_email_verified = models.BooleanField(default=False)
    # True untuk operator yang akunnya dibuatkan admin dengan password random —
    # dipaksa ganti password sebelum bisa akses dashboard.
    must_change_password = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'users'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.username} ({self.email})'


class EmailVerificationCode(models.Model):
    """Kode OTP yang dikirim ke email saat register lokal."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='verification_codes')
    code = models.CharField(max_length=6)
    is_used = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    class Meta:
        db_table = 'email_verification_codes'
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.code:
            self.code = f'{random.randint(0, 999999):06d}'
        if not self.expires_at:
            self.expires_at = timezone.now() + timedelta(
                minutes=settings.EMAIL_VERIFICATION_CODE_TTL_MINUTES
            )
        super().save(*args, **kwargs)

    @property
    def is_expired(self):
        return timezone.now() > self.expires_at

    def __str__(self):
        return f'{self.user.email} - {self.code}'


class RefreshTokenSession(models.Model):
    """Opsional: lacak sesi login per device untuk fitur logout-all-device."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sessions')
    refresh_token_jti = models.CharField(max_length=255, unique=True)
    user_agent = models.CharField(max_length=255, null=True, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    revoked = models.BooleanField(default=False)

    class Meta:
        db_table = 'refresh_token_sessions'
