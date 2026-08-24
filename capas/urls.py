from django.urls import path
from .views import map_view, map_view_with_file, layer_geojson

urlpatterns = [
    path('', map_view_with_file, name='map_view'),  # 👈 Ahora la raíz muestra la capa virtual
    path('mapa/', map_view, name='mapa'),            # (opcional) conservas la original
    path('geojson/<int:layer_id>/', layer_geojson, name='layer_geojson'),
]