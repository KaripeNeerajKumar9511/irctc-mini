from django.shortcuts import render
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny


@api_view(["GET"])
@permission_classes([AllowAny])
def ui_home(request):
    return render(request, "common/ui.html")


@api_view(["GET"])
@permission_classes([AllowAny])
def ui_admin(request):
    return render(request, "common/admin_ui.html")
