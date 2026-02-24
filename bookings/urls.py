from django.urls import path
from .views import book_train, my_bookings, booking_stats

urlpatterns = [
    path('', book_train),
    path('my/', my_bookings),
    path('stats/', booking_stats),   # GET – admin total booking counts
]