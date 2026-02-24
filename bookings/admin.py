from django.contrib import admin
from .models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'train', 'seats_booked', 'status', 'booking_time')
    list_filter = ('status', 'booking_time')
    search_fields = ('user__email', 'train__train_number')
    ordering = ('-booking_time',)
    raw_id_fields = ('user', 'train')
