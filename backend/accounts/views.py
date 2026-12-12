from django.contrib.auth import logout
from django.middleware.csrf import get_token
from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import UserSerializer


class CsrfView(APIView):
    """GET /api/accounts/csrf/ -> sets the csrftoken cookie so the SPA can send X-CSRFToken."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response({"csrfToken": get_token(request)})


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        logout(request)
        return Response(status=204)


class MeView(generics.RetrieveUpdateAPIView):
    """
    GET  /api/accounts/me/  -> current user's profile + theme prefs
    PATCH /api/accounts/me/ -> update profile fields / theme_mode / accent_color
    """

    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user
