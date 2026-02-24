from django.db import models
from django.contrib.auth.models import User
from trains.models import Train


class Booking(models.Model):
    STATUS_CHOICES = [
        ('CONFIRMED', 'Confirmed'),
        ('CANCELLED', 'Cancelled'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='bookings')
    train = models.ForeignKey(Train, on_delete=models.CASCADE, related_name='bookings')
    seats_booked = models.IntegerField()
    booking_time = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='CONFIRMED')

    class Meta:
        ordering = ['-booking_time']

    def __str__(self):
        return f"#{self.id} {self.user.email} – {self.train.train_number} ({self.seats_booked} seats) [{self.status}]"
