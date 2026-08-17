from django.contrib.gis.db import models

# Create your models here.

class TestGeometry(models.Model):
    name = models.CharField(
        max_length=150,
        verbose_name="Nombre"
    )

    geometry= models.GeometryField(
        srid=4326,
        verbose_name="Geometria"
    )

    created_at= models.DateTimeField(
        auto_now_add=True,
        verbose_name="Fecha de creacion"
    )

    def __str__(self):
        return self.name

    class Meta:
        verbose_name= "Geometria de prueba"
        verbose_name_plural = "Geometrias de prueba"