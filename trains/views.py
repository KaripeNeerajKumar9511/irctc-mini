import time
from datetime import datetime

from django.db.models import Q
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response

from common.mongo import get_mongo_db
from .models import Train


def _parse_int(value, field_name: str):
    if value is None:
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        raise ValueError(f"{field_name} must be an integer")


def _validate_required(payload, fields):
    missing = [f for f in fields if payload.get(f) in (None, "", [])]
    if missing:
        raise ValueError(f"Missing fields: {', '.join(missing)}")


def _apply_train_updates(train: Train, updates: dict) -> Train:
    for field, value in updates.items():
        if value is not None:
            setattr(train, field, value)
    if train.available_seats is None:
        train.available_seats = train.total_seats
    return train


def _validate_seat_counts(train: Train):
    if train.total_seats is None or train.available_seats is None:
        return
    if train.total_seats < 0 or train.available_seats < 0:
        raise ValueError("Seat counts cannot be negative")
    if train.available_seats > train.total_seats:
        raise ValueError("available_seats cannot exceed total_seats")


def _train_to_dict(train) -> dict:
    return {
        "id": train.id,
        "train_number": train.train_number,
        "name": train.name,
        "source": train.source,
        "destination": train.destination,
        "departure_time": str(train.departure_time),
        "arrival_time": str(train.arrival_time),
        "total_seats": train.total_seats,
        "available_seats": train.available_seats,
        "journey_date": str(train.journey_date) if train.journey_date else None,
    }


@api_view(['GET'])
def search_trains(request):
    start_time = time.time()

    source = request.GET.get("source")
    destination = request.GET.get("destination")
    date = request.GET.get("date")  # optional filter: YYYY-MM-DD
    limit = request.GET.get("limit")
    offset = request.GET.get("offset")

    if not source or not destination:
        return Response({"error": "source and destination are required"}, status=400)

    trains = Train.objects.filter(
        source__iexact=source,
        destination__iexact=destination,
    )

    # Date filter — match by journey_date if provided
    if date:
        trains = trains.filter(journey_date=date)

    execution_time = time.time() - start_time

    # Log to MongoDB (fail silently if Mongo is unavailable)
    try:
        get_mongo_db().search_logs.insert_one({
            "endpoint": "/api/trains/search/",
            "params": {
                "source": source,
                "destination": destination,
                "date": date,
                "limit": limit,
                "offset": offset,
            },
            "user_id": request.user.id,
            "execution_time": execution_time,
            "timestamp": datetime.utcnow(),
        })
    except Exception:
        pass

    # Pagination
    try:
        offset_i = int(offset) if offset is not None else 0
        limit_i = int(limit) if limit is not None else 50
    except ValueError:
        return Response({"error": "limit/offset must be integers"}, status=400)

    trains = trains.order_by("id")[offset_i: offset_i + limit_i]
    data = [_train_to_dict(t) for t in trains]

    return Response(data)


@api_view(["GET"])
@permission_classes([IsAdminUser])
def list_trains(request):
    """
    List all trains (Admin only) with optional q= filter and pagination.
    Returns: { total, trains: [...] }
    """
    q      = request.GET.get("q", "").strip()
    limit  = int(request.GET.get("limit",  100))
    offset = int(request.GET.get("offset", 0))

    qs = Train.objects.all().order_by("id")
    if q:
        qs = qs.filter(
            Q(train_number__icontains=q) |
            Q(name__icontains=q) |
            Q(source__icontains=q) |
            Q(destination__icontains=q)
        )

    total  = qs.count()
    trains = qs[offset: offset + limit]
    return Response({"total": total, "trains": [_train_to_dict(t) for t in trains]})


@api_view(["POST"])
@permission_classes([IsAdminUser])
def upsert_train(request):
    """
    Create or update a train (Admin only).

    If `id` is provided, updates that Train.
    Otherwise, uses `train_number` uniqueness to update-or-create.
    """
    payload = request.data or {}

    try:
        train_id_i = _parse_int(payload.get("id"), "id")
        total_seats_i = _parse_int(payload.get("total_seats"), "total_seats")
        available_seats_i = _parse_int(payload.get("available_seats"), "available_seats")
    except ValueError as e:
        return Response({"error": str(e)}, status=400)

    journey_date = payload.get("journey_date") or None

    if train_id_i is not None:
        try:
            train = Train.objects.get(id=train_id_i)
        except Train.DoesNotExist:
            return Response({"error": "Train not found"}, status=404)
        created = False
    else:
        try:
            _validate_required(
                payload,
                ["train_number", "name", "source", "destination", "departure_time", "arrival_time", "total_seats"],
            )
        except ValueError as e:
            return Response({"error": str(e)}, status=400)

        train, created = Train.objects.get_or_create(
            train_number=payload.get("train_number"),
            defaults={
                "name": payload.get("name"),
                "source": payload.get("source"),
                "destination": payload.get("destination"),
                "departure_time": payload.get("departure_time"),
                "arrival_time": payload.get("arrival_time"),
                "total_seats": total_seats_i,
                "available_seats": available_seats_i if available_seats_i is not None else total_seats_i,
                "journey_date": journey_date,
            },
        )

    updates = {
        "train_number": payload.get("train_number"),
        "name": payload.get("name"),
        "source": payload.get("source"),
        "destination": payload.get("destination"),
        "departure_time": payload.get("departure_time"),
        "arrival_time": payload.get("arrival_time"),
        "total_seats": total_seats_i,
        "available_seats": available_seats_i,
        "journey_date": journey_date,
    }
    train = _apply_train_updates(train, updates)

    try:
        _validate_seat_counts(train)
    except ValueError as e:
        return Response({"error": str(e)}, status=400)

    train.save()

    return Response(
        {
            "created": created,
            **_train_to_dict(train),
        },
        status=201 if created else 200,
    )