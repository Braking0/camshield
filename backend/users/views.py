"""Auth & profile endpoints."""

from rest_framework import generics, permissions
from rest_framework_simplejwt.views import TokenObtainPairView

from .serializers import (RegisterSerializer, UserSerializer,
                          CamShieldTokenSerializer)


class RegisterView(generics.CreateAPIView):
    """POST /api/auth/register — create a new citizen account."""
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class LoginView(TokenObtainPairView):
    """POST /api/auth/login — obtain JWT access + refresh tokens."""
    serializer_class = CamShieldTokenSerializer


class MeView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/auth/me — the current user's profile."""
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user
