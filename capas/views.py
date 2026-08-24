from django.shortcuts import render, get_object_or_404
import json
from .models import UploadedLayer, UploadedFeature
from django.http import JsonResponse

def map_view(request):
    capas = UploadedLayer.objects.filter(status="processed")
    context = {
        "capas": capas,
    }

    return render(
        request,
        "capas/mapa.html",
        context,
    )

def map_view_with_file(request):
    capas = UploadedLayer.objects.filter(status="processed")
    
    # Crear lista con metadatos completos
    capas_con_metadatos = []
    
    for capa in capas:
        capas_con_metadatos.append({
            'id': str(capa.id),
            'name': capa.name,
            'descripcion': capa.description if capa.description else 'Sin descripción',
            'fuente': 'Usuario o fuente no especificada',  # No tienes campo fuente
            'fecha': capa.created_at.strftime('%Y-%m-%d') if capa.created_at else 'No especificada',
        })
    
    # Agregar capa virtual de deforestación con metadatos
    capas_con_metadatos.append({
        'id': 'deforestacion_virtual',
        'name': ' Deforestación CDMX 1986-2016',
        'descripcion': 'Polígonos de deforestación en la Ciudad de México (1986-2016)',
        'fuente': 'CONAFOR / INEGI',
        'fecha': '2023-08-15',
    })
    
    
    context = {
        'capas': capas_con_metadatos,
    }
    return render(request, 'capas/mapa.html', context)

def layer_geojson(request, layer_id):
    capa = get_object_or_404(
        UploadedLayer,
        pk=layer_id,
    )

    elementos = UploadedFeature.objects.filter(
        layer=capa
    )

    features = []

    for elemento in elementos:

        if not elemento.geometry:
            continue

        feature = {
            "type": "Feature",

            "geometry": json.loads(
                elemento.geometry.geojson
            ),

            "properties": (
                elemento.properties or {}
            ),
        }

        features.append(feature)

    geojson = {
        "type": "FeatureCollection",
        "features": features,
    }

    return JsonResponse(geojson)
    

