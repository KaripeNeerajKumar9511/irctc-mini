from django.urls import path
from .views import register
from .tokens import EmailTokenObtainPairView

urlpatterns = [
    path('register/', register),
    path('login/', EmailTokenObtainPairView.as_view()),
]