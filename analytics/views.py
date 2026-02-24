from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from common.mongo import get_mongo_db

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def top_routes(request):
    pipeline = [
        {
            "$group": {
                "_id": {
                    "source": "$params.source",
                    "destination": "$params.destination"
                },
                "count": {"$sum": 1}
            }
        },
        {"$sort": {"count": -1}},
        {"$limit": 5}
    ]

    result = list(get_mongo_db().search_logs.aggregate(pipeline))
    out = [
        {"source": r["_id"].get("source"), "destination": r["_id"].get("destination"), "count": r["count"]}
        for r in result
    ]
    return Response(out)