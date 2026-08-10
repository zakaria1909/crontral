import secrets

from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.utils.text import slugify
from rest_framework import serializers

from .models import AuthProvider, EmailVerificationCode, Organization, Role

User = get_user_model()


def generate_unique_slug(name: str) -> str:
    base = slugify(name) or 'workspace'
    slug = base
    suffix = 1
    while Organization.objects.filter(slug=slug).exists():
        suffix += 1
        slug = f'{base}-{suffix}'
    return slug


class RegisterSerializer(serializers.ModelSerializer):
    """
    Register pakai email + username + password. Belum bisa login sebelum
    verifikasi email. Setiap register publik otomatis bikin Organization
    (workspace) baru dan user-nya jadi admin di situ — mirip alur
    Slack/Notion (orang pertama yang daftar = pemilik workspace).
    Operator TIDAK bisa register lewat sini — akunnya dibuatkan admin
    lewat endpoint OperatorCreateSerializer.
    """
    password = serializers.CharField(write_only=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True)
    organization_name = serializers.CharField(
        write_only=True, required=False, help_text='Nama workspace/organisasi. Default: "<username>\'s workspace".',
    )

    class Meta:
        model = User
        fields = ('username', 'email', 'password', 'password_confirm', 'organization_name')

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('Email sudah terdaftar.')
        return value

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError('Username sudah dipakai.')
        return value

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({'password_confirm': 'Password tidak sama.'})
        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        org_name = validated_data.pop('organization_name', None) or f"{validated_data['username']}'s workspace"

        organization = Organization.objects.create(name=org_name, slug=generate_unique_slug(org_name))

        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password'],
            auth_provider=AuthProvider.LOCAL,
            is_email_verified=False,
            organization=organization,
            role=Role.ADMIN,
        )
        return user


class VerifyEmailSerializer(serializers.Serializer):
    email = serializers.EmailField()
    code = serializers.CharField(max_length=6)

    def validate(self, attrs):
        try:
            user = User.objects.get(email__iexact=attrs['email'])
        except User.DoesNotExist:
            raise serializers.ValidationError({'email': 'Email tidak ditemukan.'})

        if user.is_email_verified:
            raise serializers.ValidationError({'email': 'Email sudah terverifikasi.'})

        verification = (
            EmailVerificationCode.objects.filter(user=user, code=attrs['code'], is_used=False)
            .order_by('-created_at')
            .first()
        )
        if verification is None:
            raise serializers.ValidationError({'code': 'Kode salah.'})
        if verification.is_expired:
            raise serializers.ValidationError({'code': 'Kode sudah kedaluwarsa, minta kode baru.'})

        attrs['user'] = user
        attrs['verification'] = verification
        return attrs


class ResendVerificationCodeSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        try:
            user = User.objects.get(email__iexact=value)
        except User.DoesNotExist:
            raise serializers.ValidationError('Email tidak ditemukan.')
        if user.is_email_verified:
            raise serializers.ValidationError('Email sudah terverifikasi.')
        return value


class LoginSerializer(serializers.Serializer):
    """Login pakai username ATAU email + password (lihat backends.UsernameOrEmailBackend)."""
    identifier = serializers.CharField(help_text='username atau email')
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        request = self.context.get('request')
        user = authenticate(request=request, username=attrs['identifier'], password=attrs['password'])
        if user is None:
            raise serializers.ValidationError('Username/email atau password salah.')
        if not user.is_active:
            raise serializers.ValidationError('Akun nonaktif.')
        if user.auth_provider == AuthProvider.LOCAL and not user.is_email_verified:
            raise serializers.ValidationError('Email belum diverifikasi. Cek kode yang dikirim ke emailmu.')
        attrs['user'] = user
        return attrs


class GoogleAuthSerializer(serializers.Serializer):
    """Dipakai untuk register & login via Google — id_token dari Google Sign-In di frontend."""
    id_token = serializers.CharField()


class UserSerializer(serializers.ModelSerializer):
    organization_name = serializers.CharField(source='organization.name', read_only=True)

    class Meta:
        model = User
        fields = (
            'id', 'username', 'email', 'role', 'auth_provider',
            'avatar_url', 'is_email_verified', 'must_change_password',
            'organization', 'organization_name', 'created_at',
        )
        read_only_fields = fields


class OperatorCreateSerializer(serializers.ModelSerializer):
    """
    Dipakai ADMIN untuk menambah operator baru di organization-nya sendiri.
    Password digenerate random, ditampilkan SEKALI di response (mirip
    agent_api_key), operator wajib ganti password di login pertama.
    """
    class Meta:
        model = User
        fields = ('id', 'username', 'email')
        read_only_fields = ('id',)

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('Email sudah terdaftar.')
        return value

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError('Username sudah dipakai.')
        return value

    def create(self, validated_data):
        admin = self.context['request'].user
        temp_password = secrets.token_urlsafe(9)  # ~12 karakter, cukup kuat buat sekali pakai

        operator = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=temp_password,
            auth_provider=AuthProvider.LOCAL,
            is_email_verified=True,  # dibuatkan admin, gak perlu verifikasi email lagi
            organization=admin.organization,
            role=Role.OPERATOR,
            must_change_password=True,
        )
        operator._temp_password = temp_password  # dipakai view untuk response, gak disimpan ke DB
        return operator


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, validators=[validate_password])
    new_password_confirm = serializers.CharField(write_only=True)

    def validate(self, attrs):
        user = self.context['request'].user
        if not user.check_password(attrs['old_password']):
            raise serializers.ValidationError({'old_password': 'Password lama salah.'})
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError({'new_password_confirm': 'Password baru tidak sama.'})
        return attrs
