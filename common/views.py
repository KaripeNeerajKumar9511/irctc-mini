from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def api_root(request):
    return Response(
        {
            "service": "irctc_mini",
            "message": "Backend is running. Use the /api/* endpoints.",
            "routes": {
                "ui": "/ui/",
                "register": "/api/register/",
                "login": "/api/login/",
                "train_search": "/api/trains/search/?source=&destination=&date=&limit=&offset=",
                "train_upsert_admin": "/api/trains/",
                "book": "/api/bookings/",
                "my_bookings": "/api/bookings/my/",
                "top_routes": "/api/analytics/top-routes/",
            },
        }
    )
