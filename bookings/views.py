from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from django.db import transaction

from trains.models import Train
from .models import Booking


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def book_train(request):
    train_id = request.data.get("train_id")
    seats_raw = request.data.get("seats")

    if not train_id:
        return Response({"error": "train_id is required"}, status=400)
    if seats_raw is None:
        return Response({"error": "seats is required"}, status=400)

    try:
        seats = int(seats_raw)
    except (TypeError, ValueError):
        return Response({"error": "seats must be an integer"}, status=400)

    if seats <= 0:
        return Response({"error": "seats must be > 0"}, status=400)

    with transaction.atomic():
        try:
            train = Train.objects.select_for_update().get(id=train_id)
        except Train.DoesNotExist:
            return Response({"error": "Train not found"}, status=404)

        if train.available_seats < seats:
            return Response(
                {"error": f"Not enough seats. Only {train.available_seats} available."},
                status=400,
            )

        train.available_seats -= seats
        train.save()

        booking = Booking.objects.create(
            user=request.user,
            train=train,
            seats_booked=seats,
            status='CONFIRMED',
        )

    return Response(
        {
            "message": "Booking successful",
            "booking_id": booking.id,
            "train_id": train.id,
            "train_number": train.train_number,
            "train_name": train.name,
            "source": train.source,
            "destination": train.destination,
            "seats_booked": booking.seats_booked,
            "status": booking.status,
            "available_seats_remaining": train.available_seats,
            "booking_time": booking.booking_time,
        },
        status=201,
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def my_bookings(request):
    qs = (
        Booking.objects.filter(user=request.user)
        .select_related("train")
        .order_by("-booking_time")
    )

    data = []
    for b in qs:
        t = b.train
        data.append(
            {
                "id": b.id,
                "seats_booked": b.seats_booked,
                "booking_time": b.booking_time,
                "status": b.status,
                "train": {
                    "id": t.id,
                    "train_number": t.train_number,
                    "name": t.name,
                    "source": t.source,
                    "destination": t.destination,
                    "departure_time": str(t.departure_time),
                    "arrival_time": str(t.arrival_time),
                    "total_seats": t.total_seats,
                    "available_seats": t.available_seats,
                    "journey_date": str(t.journey_date) if t.journey_date else None,
                },
            }
        )

    return Response(data)


@api_view(["GET"])
@permission_classes([IsAdminUser])
def booking_stats(request):
    """Admin-only: return total booking count across all users."""
    total = Booking.objects.count()
    confirmed = Booking.objects.filter(status='CONFIRMED').count()
    cancelled = Booking.objects.filter(status='CANCELLED').count()
    return Response({"total": total, "confirmed": confirmed, "cancelled": cancelled})