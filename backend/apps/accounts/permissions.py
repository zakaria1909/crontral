from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsAdminRole(BasePermission):
    """Hanya user dengan role='admin' yang boleh akses."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and getattr(request.user, 'role', None) == 'admin'
        )


class IsAdminOrReadOnly(BasePermission):
    """Semua user login boleh baca (GET/HEAD/OPTIONS), tapi hanya admin yang boleh ubah data."""

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        if request.method in SAFE_METHODS:
            return True
        return getattr(request.user, 'role', None) == 'admin'
