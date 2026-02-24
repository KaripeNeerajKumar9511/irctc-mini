from django.urls import path
from .ui_views import ui_home, ui_admin

urlpatterns = [
    path("", ui_home),
    path("admin/", ui_admin),
]
