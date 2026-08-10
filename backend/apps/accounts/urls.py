from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    AdminListView,
    ChangePasswordView,
    GoogleAuthView,
    LoginView,
    LogoutView,
    MeView,
    OperatorDetailView,
    OperatorListCreateView,
    OrganizationView,
    PromoteOperatorView,
    RegisterView,
    ResendVerificationCodeView,
    VerifyEmailView,
)

app_name = 'accounts'

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('verify-email/', VerifyEmailView.as_view(), name='verify-email'),
    path('resend-code/', ResendVerificationCodeView.as_view(), name='resend-code'),
    path('login/', LoginView.as_view(), name='login'),
    path('google/', GoogleAuthView.as_view(), name='google-auth'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('me/', MeView.as_view(), name='me'),
    path('change-password/', ChangePasswordView.as_view(), name='change-password'),
    path('operators/', OperatorListCreateView.as_view(), name='operator-list-create'),
    path('operators/<uuid:pk>/', OperatorDetailView.as_view(), name='operator-detail'),
    path('operators/<uuid:pk>/promote/', PromoteOperatorView.as_view(), name='operator-promote'),
    path('admins/', AdminListView.as_view(), name='admin-list'),
    path('organization/', OrganizationView.as_view(), name='organization'),
]
