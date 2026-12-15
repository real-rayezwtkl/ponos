import re

from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Q
from django.middleware.csrf import get_token
from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from .serializers import UserSerializer


USERNAME_RE = re.compile(r"^[A-Za-z0-9_.]{3,30}$")


class AuthRateThrottle(AnonRateThrottle):
    scope = "auth"


class RegisterView(APIView):
    """POST /api/accounts/register/ {username, email, password, first_name?} -> creates + signs in."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [AuthRateThrottle]

    def post(self, request):
        User = get_user_model()
        username = str(request.data.get("username", "")).strip()
        email = str(request.data.get("email", "")).strip().lower()
        password = str(request.data.get("password", ""))
        first_name = str(request.data.get("first_name", "")).strip()[:150]

        errors = {}
        if not USERNAME_RE.match(username):
            errors["username"] = "Use 3–30 letters, numbers, dots or underscores."
        elif User.objects.filter(username__iexact=username).exists():
            errors["username"] = "That username is taken."
        if "@" not in email or "." not in email.split("@")[-1]:
            errors["email"] = "Enter a valid email address."
        elif User.objects.filter(email__iexact=email).exists():
            errors["email"] = "An account with this email already exists. Try signing in."
        if "password" not in errors:
            try:
                validate_password(password, User(username=username, email=email))
            except DjangoValidationError as exc:
                errors["password"] = " ".join(exc.messages)
        if errors:
            return Response(errors, status=400)

        user = User.objects.create_user(username=username, email=email, password=password, first_name=first_name)
        login(request, user, backend="django.contrib.auth.backends.ModelBackend")
        return Response(UserSerializer(user).data, status=201)


class LoginView(APIView):
    """POST /api/accounts/login/ {identifier (email or username), password}."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [AuthRateThrottle]

    def post(self, request):
        User = get_user_model()
        identifier = str(request.data.get("identifier", "")).strip()
        password = str(request.data.get("password", ""))
        candidate = User.objects.filter(Q(username__iexact=identifier) | Q(email__iexact=identifier)).first()
        user = authenticate(request, username=candidate.username, password=password) if candidate else None
        if user is None:
            # One generic message so the form can't be used to discover which accounts exist.
            return Response({"detail": "Incorrect email/username or password."}, status=400)
        login(request, user, backend="django.contrib.auth.backends.ModelBackend")
        return Response(UserSerializer(user).data)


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
