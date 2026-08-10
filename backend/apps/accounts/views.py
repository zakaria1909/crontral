from django.conf import settings
from django.contrib.auth import get_user_model
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .models import AuthProvider, Role
from .serializers import (
    ChangePasswordSerializer,
    GoogleAuthSerializer,
    LoginSerializer,
    OperatorCreateSerializer,
    RegisterSerializer,
    ResendVerificationCodeSerializer,
    UserSerializer,
    VerifyEmailSerializer,
    generate_unique_slug,
)
from .models import Organization
from .permissions import IsAdminRole
from .utils import create_and_send_verification_code

User = get_user_model()


def _tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {
        'access': str(refresh.access_token),
        'refresh': str(refresh),
    }


class RegisterView(APIView):
    """POST /api/auth/register/ — {username, email, password, password_confirm}"""
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        create_and_send_verification_code(user)

        return Response(
            {
                'message': 'Registrasi berhasil. Cek email kamu untuk kode verifikasi.',
                'email': user.email,
            },
            status=status.HTTP_201_CREATED,
        )


class VerifyEmailView(APIView):
    """POST /api/auth/verify-email/ — {email, code} -> aktifkan akun + issue JWT langsung."""
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = VerifyEmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data['user']
        verification = serializer.validated_data['verification']

        verification.is_used = True
        verification.save(update_fields=['is_used'])

        user.is_email_verified = True
        user.save(update_fields=['is_email_verified'])

        tokens = _tokens_for_user(user)
        return Response(
            {'message': 'Email berhasil diverifikasi.', 'user': UserSerializer(user).data, **tokens},
            status=status.HTTP_200_OK,
        )


class ResendVerificationCodeView(APIView):
    """POST /api/auth/resend-code/ — {email}"""
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ResendVerificationCodeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = User.objects.get(email__iexact=serializer.validated_data['email'])
        create_and_send_verification_code(user)

        return Response({'message': 'Kode verifikasi baru sudah dikirim.'}, status=status.HTTP_200_OK)


class LoginView(APIView):
    """POST /api/auth/login/ — {identifier, password}. identifier = username ATAU email."""
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data['user']
        tokens = _tokens_for_user(user)
        return Response({'user': UserSerializer(user).data, **tokens}, status=status.HTTP_200_OK)


class GoogleAuthView(APIView):
    """
    POST /api/auth/google/ — {id_token}
    Dipakai untuk REGISTER & LOGIN sekaligus: kalau google_id belum ada -> buat user baru
    (auto is_email_verified=True), kalau sudah ada -> langsung login.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = GoogleAuthSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        token = serializer.validated_data['id_token']

        try:
            payload = google_id_token.verify_oauth2_token(
                token, google_requests.Request(), settings.GOOGLE_OAUTH_CLIENT_ID,
            )
        except ValueError:
            return Response({'detail': 'id_token Google tidak valid.'}, status=status.HTTP_400_BAD_REQUEST)

        google_id = payload['sub']
        email = payload.get('email')
        name = payload.get('name') or email.split('@')[0]
        avatar_url = payload.get('picture')

        user = User.objects.filter(google_id=google_id).first()
        if user is None:
            # Kalau email sudah pernah dipakai untuk register lokal, tautkan akunnya
            user = User.objects.filter(email__iexact=email).first()
            if user is None:
                base_username = name.replace(' ', '').lower()
                username = base_username
                suffix = 1
                while User.objects.filter(username__iexact=username).exists():
                    suffix += 1
                    username = f'{base_username}{suffix}'
                user = User.objects.create_user(
                    username=username,
                    email=email,
                    password=None,
                )
                org_name = f"{username}'s workspace"
                user.organization = Organization.objects.create(name=org_name, slug=generate_unique_slug(org_name))
                user.role = Role.ADMIN
            user.google_id = google_id
            user.auth_provider = AuthProvider.GOOGLE
            user.is_email_verified = True
            user.avatar_url = avatar_url
            user.save()

        tokens = _tokens_for_user(user)
        return Response({'user': UserSerializer(user).data, **tokens}, status=status.HTTP_200_OK)


class LogoutView(APIView):
    """POST /api/auth/logout/ — {refresh} -> blacklist refresh token."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response({'detail': 'refresh token wajib diisi.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
        except TokenError:
            return Response({'detail': 'Refresh token tidak valid.'}, status=status.HTTP_400_BAD_REQUEST)

        return Response({'message': 'Berhasil logout.'}, status=status.HTTP_200_OK)


class OperatorListCreateView(APIView):
    """
    GET  /api/auth/operators/  — daftar operator di organization admin yang login.
    POST /api/auth/operators/  — admin bikin operator baru. Password random
        dikembalikan SEKALI di response — tidak disimpan/ditampilkan lagi setelahnya.
    """
    permission_classes = [IsAdminRole]

    def get(self, request):
        operators = User.objects.filter(organization=request.user.organization, role=Role.OPERATOR)
        return Response(UserSerializer(operators, many=True).data)

    def post(self, request):
        serializer = OperatorCreateSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        operator = serializer.save()

        return Response(
            {
                'user': UserSerializer(operator).data,
                'temporary_password': operator._temp_password,
                'message': 'Simpan password ini sekarang — tidak akan ditampilkan lagi setelah ini.',
            },
            status=status.HTTP_201_CREATED,
        )


class OperatorDetailView(APIView):
    """DELETE /api/auth/operators/{id}/ — admin hapus operator dari organization-nya."""
    permission_classes = [IsAdminRole]

    def delete(self, request, pk):
        operator = User.objects.filter(
            id=pk, organization=request.user.organization, role=Role.OPERATOR,
        ).first()
        if operator is None:
            return Response({'detail': 'Operator tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)
        operator.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class PromoteOperatorView(APIView):
    """
    POST /api/auth/operators/{id}/promote/
    Naikkan operator jadi admin di organization yang sama. Admin-only.
    Berguna kalau mau berbagi kepemilikan workspace ke lebih dari satu orang.
    """
    permission_classes = [IsAdminRole]

    def post(self, request, pk):
        operator = User.objects.filter(
            id=pk, organization=request.user.organization, role=Role.OPERATOR,
        ).first()
        if operator is None:
            return Response({'detail': 'Operator tidak ditemukan.'}, status=status.HTTP_404_NOT_FOUND)

        operator.role = Role.ADMIN
        operator.save(update_fields=['role'])
        return Response(UserSerializer(operator).data, status=status.HTTP_200_OK)


class AdminListView(APIView):
    """GET /api/auth/admins/ — daftar admin di organization user yang login."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        admins = User.objects.filter(organization=request.user.organization, role=Role.ADMIN)
        return Response(UserSerializer(admins, many=True).data)


class OrganizationView(APIView):
    """
    GET  /api/auth/organization/ — info workspace user yang login.
    PATCH /api/auth/organization/ — ganti nama workspace. Admin-only.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        org = request.user.organization
        if org is None:
            return Response({'detail': 'Kamu belum tergabung di organization manapun.'}, status=status.HTTP_404_NOT_FOUND)
        return Response({
            'id': org.id,
            'name': org.name,
            'slug': org.slug,
            'created_at': org.created_at,
            'member_count': User.objects.filter(organization=org).count(),
        })

    def patch(self, request):
        if request.user.role != Role.ADMIN:
            return Response({'detail': 'Cuma admin yang bisa mengubah nama workspace.'}, status=status.HTTP_403_FORBIDDEN)

        org = request.user.organization
        new_name = request.data.get('name', '').strip()
        if not new_name:
            return Response({'name': 'Nama workspace gak boleh kosong.'}, status=status.HTTP_400_BAD_REQUEST)

        org.name = new_name
        org.save(update_fields=['name'])
        return Response({'id': org.id, 'name': org.name, 'slug': org.slug})


class ChangePasswordView(APIView):
    """
    POST /api/auth/change-password/ — {old_password, new_password, new_password_confirm}
    Dipakai operator yang must_change_password=True (wajib ganti password
    random dari admin), tapi bisa juga dipakai siapa saja buat ganti password biasa.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)

        user = request.user
        user.set_password(serializer.validated_data['new_password'])
        user.must_change_password = False
        user.save(update_fields=['password', 'must_change_password'])

        tokens = _tokens_for_user(user)
        return Response(
            {'message': 'Password berhasil diganti.', 'user': UserSerializer(user).data, **tokens},
            status=status.HTTP_200_OK,
        )


class MeView(APIView):
    """GET /api/auth/me/ — data user yang sedang login."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data, status=status.HTTP_200_OK)
