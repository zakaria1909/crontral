from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin

from .models import EmailVerificationCode, Organization, RefreshTokenSession, User


@admin.register(Organization)
class OrganizationAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'created_at')
    search_fields = ('name', 'slug')


@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    list_display = ('username', 'email', 'organization', 'role', 'auth_provider', 'is_email_verified', 'is_active', 'created_at')
    list_filter = ('role', 'auth_provider', 'is_email_verified', 'is_active', 'organization')
    search_fields = ('username', 'email')
    ordering = ('-created_at',)
    fieldsets = DjangoUserAdmin.fieldsets + (
        (
            'Crontral',
            {
                'fields': (
                    'organization', 'role', 'auth_provider', 'google_id',
                    'avatar_url', 'is_email_verified', 'must_change_password',
                ),
            },
        ),
    )


@admin.register(EmailVerificationCode)
class EmailVerificationCodeAdmin(admin.ModelAdmin):
    list_display = ('user', 'code', 'is_used', 'created_at', 'expires_at')
    list_filter = ('is_used',)
    search_fields = ('user__email', 'code')


@admin.register(RefreshTokenSession)
class RefreshTokenSessionAdmin(admin.ModelAdmin):
    list_display = ('user', 'user_agent', 'ip_address', 'revoked', 'created_at')
    list_filter = ('revoked',)
