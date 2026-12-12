from django.urls import path

from .views import CsrfView, LogoutView, MeView

urlpatterns = [
    path("me/", MeView.as_view(), name="me"),
    path("csrf/", CsrfView.as_view(), name="csrf"),
    path("logout/", LogoutView.as_view(), name="logout"),
]
