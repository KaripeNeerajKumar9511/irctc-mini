from django.contrib import admin
from .models import Train


@admin.register(Train)
class TrainAdmin(admin.ModelAdmin):
    list_display = ('train_number', 'name', 'source', 'destination', 'departure_time', 'arrival_time', 'total_seats', 'available_seats', 'journey_date')
    list_filter = ('source', 'destination', 'journey_date')
    search_fields = ('train_number', 'name', 'source', 'destination')
    ordering = ('train_number',)
