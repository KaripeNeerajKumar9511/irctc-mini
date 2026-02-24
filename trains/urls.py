from django.urls import path
from .views import search_trains, upsert_train, list_trains

urlpatterns = [
    path('search/', search_trains),
    path('', upsert_train),          # POST  – admin create/update
    path('list/', list_trains),      # GET   – admin list all trains
]