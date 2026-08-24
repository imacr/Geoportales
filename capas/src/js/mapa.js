// ==========================================
// 1. ESPERA A QUE EL DOM ESTÉ LISTO
// ==========================================
document.addEventListener("DOMContentLoaded", function () {
    console.log("DOM cargado correctamente");

    // ==========================================
    // 2. CREACIÓN DEL MAPA
    // ==========================================
    const map = L.map("map").setView([23.6345, -102.5528], 5);

    // ==========================================
    // 3. MAPAS BASE
    // ==========================================
    const baseOSM = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap"
    });
    const baseSatellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri'
    });
    const baseDark = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 20,
        attribution: '&copy; OpenStreetMap &copy; CARTO'
    });
    const baseLight = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 20,
        attribution: '&copy; OpenStreetMap &copy; CARTO'
    });

    let currentBaseLayer = baseOSM;
    baseOSM.addTo(map);

    // ==========================================
    // 4. CONTROL DE CAMBIO DE FONDO
    // ==========================================
    var BaseMapControl = L.Control.extend({
        options: { position: 'topright' },
        onAdd: function () {
            var container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
            container.id = 'base-map-container';
            var select = document.createElement('select');
            select.id = 'base-map-select';
            select.className = 'form-select form-select-sm';
            select.innerHTML = `
                <option value="osm">OpenStreetMap (Original)</option>
                <option value="satellite">Satelital (Fotografías)</option>
                <option value="dark">Oscuro (Night Mode)</option>
                <option value="light">Minimalista (Claro)</option>
            `;
            container.appendChild(select);
            L.DomEvent.disableClickPropagation(container);
            L.DomEvent.disableScrollPropagation(container);
            return container;
        }
    });
    map.addControl(new BaseMapControl());

    const baseMapSelect = document.getElementById('base-map-select');
    if (baseMapSelect) {
        baseMapSelect.addEventListener('change', function () {
            map.removeLayer(currentBaseLayer);
            const val = this.value;
            if (val === 'satellite') currentBaseLayer = baseSatellite;
            else if (val === 'dark') currentBaseLayer = baseDark;
            else if (val === 'light') currentBaseLayer = baseLight;
            else currentBaseLayer = baseOSM;
            currentBaseLayer.addTo(map);
        });
    }

    // ==========================================
    // 5. VARIABLES GLOBALES
    // ==========================================
    const loadedLayers = {};
    let defLayer = null;
    let currentStyle = 'red';
    let uniqueCounter = 0;
    let showIds = false;
    const boundaryLayers = { estados: null, municipios: null };

    // ==========================================
    // 6. FUNCIÓN DE ESTILO
    // ==========================================
    function getStyle(feature) {
        if (currentStyle === 'red') {
            return { fillColor: "#e63946", color: "#0f0f0f", weight: 1, fillOpacity: 0.8 };
        } else if (currentStyle === 'id') {
            const id = feature.properties.ID || 0;
            const hue = (id * 137.5) % 360;
            return { fillColor: `hsl(${hue}, 70%, 50%)`, color: "#0f0f0f", weight: 1, fillOpacity: 0.75 };
        } else if (currentStyle === 'poligono') {
            const id = feature.properties._id || 0;
            const hue = (id * 47) % 360;
            return { fillColor: `hsl(${hue}, 85%, 55%)`, color: "#0d0c0c", weight: 1, fillOpacity: 0.75 };
        }
    }

    // ==========================================
    // 7. ACTUALIZAR TOOLTIPS (IDs)
    // ==========================================
    function updateTooltips(layer) {
        if (!layer) return;
        layer.eachLayer(function (leafletLayer) {
            const feature = leafletLayer.feature;
            if (!feature || !feature.properties) return;
            let tooltipText = (currentStyle === 'id') ? `ID: ${feature.properties.ID}` : `ID: ${feature.properties._id}`;
            if (showIds) {
                leafletLayer.bindTooltip(tooltipText, {
                    permanent: true,
                    direction: 'center',
                    className: 'mi-etiqueta',
                    opacity: 0.9
                });
            } else {
                leafletLayer.unbindTooltip();
            }
        });
    }

    // ==========================================
    // 8. FUNCIÓN showMetadata (CORREGIDA)
    // ==========================================
    window.showMetadata = function(layerId, feature = null) {
        console.log("showMetadata llamado con:", layerId, feature ? "con feature" : "sin feature");

        const panel = document.getElementById('metadata-details');
        const placeholder = document.getElementById('metadata-placeholder');
        if (!panel || !placeholder) {
            console.error("No se encontró el panel de metadatos en el HTML");
            return;
        }

        const checkbox = document.querySelector(`.layer-checkbox[value="${layerId}"]`);
        console.log("Checkbox encontrado:", checkbox);

        // Si hay feature (clic en polígono)
        if (feature) {
            const props = feature.properties || {};
            document.getElementById('meta-name').textContent = props.name || props.NOMBRE || props.nombre || (checkbox ? checkbox.dataset.name : 'Sin nombre');
            document.getElementById('meta-desc').textContent = props.descripcion || props.DESCRIPCION || (checkbox ? checkbox.dataset.desc : 'Sin descripción');
            document.getElementById('meta-source').textContent = props.fuente || props.FUENTE || (checkbox ? checkbox.dataset.source : 'Desconocida');
            document.getElementById('meta-date').textContent = props.fecha || props.FECHA || (checkbox ? checkbox.dataset.date : 'No especificada');
            document.getElementById('meta-geometry').textContent = feature.geometry ? feature.geometry.type : 'Desconocida';
            const exclude = ['name', 'nombre', 'NOMBRE', 'descripcion', 'DESCRIPCION', 'fuente', 'FUENTE', 'fecha', 'FECHA', 'ID', '_id'];
            const attrs = Object.keys(props).filter(k => !exclude.includes(k.toLowerCase()));
            document.getElementById('meta-attrs').textContent = attrs.length > 0 ? attrs.join(', ') : 'Ninguno';
            panel.style.display = 'block';
            placeholder.style.display = 'none';
            console.log("Metadatos de feature mostrados");
            return;
        }

        // Solo layerId
        if (checkbox) {
            document.getElementById('meta-name').textContent = checkbox.dataset.name || 'Sin nombre';
            document.getElementById('meta-desc').textContent = checkbox.dataset.desc || 'Sin descripción';
            document.getElementById('meta-source').textContent = checkbox.dataset.source || 'Desconocida';
            document.getElementById('meta-date').textContent = checkbox.dataset.date || 'No especificada';
            document.getElementById('meta-geometry').textContent = 'Capa completa';
            document.getElementById('meta-attrs').textContent = 'Haz clic en un polígono para ver atributos.';
            panel.style.display = 'block';
            placeholder.style.display = 'none';
            console.log("Metadatos de capa mostrados");
        } else {
            document.getElementById('meta-name').textContent = layerId;
            document.getElementById('meta-desc').textContent = 'Capa sin metadatos';
            document.getElementById('meta-source').textContent = 'Desconocida';
            document.getElementById('meta-date').textContent = 'No especificada';
            document.getElementById('meta-geometry').textContent = 'Desconocida';
            document.getElementById('meta-attrs').textContent = 'Ninguno';
            panel.style.display = 'block';
            placeholder.style.display = 'none';
            console.log("Metadatos por defecto mostrados");
        }
    };

    // ==========================================
    // 9. EVENTOS PARA BOTONES "Info"
    // ==========================================
    document.querySelectorAll('.metadata-btn').forEach(btn => {
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            const layerId = this.dataset.layerId;
            console.log("Botón Info clickeado, layerId:", layerId);
            window.showMetadata(layerId, null);
        });
    });

    // ==========================================
    // 10. EVENTOS PARA CHECKBOX (activar capas)
    // ==========================================
    const checkboxes = document.querySelectorAll(".layer-checkbox");
    checkboxes.forEach(function (checkbox) {
        checkbox.addEventListener("change", function () {
            const layerId = this.value;
            console.log("Checkbox cambiado:", layerId, this.checked);

            // ---------- DEFORESTACIÓN ----------
            if (layerId === "deforestacion_virtual") {
                if (this.checked) {
                    fetch("/media/layers/2026/08/deforestacion_cdmx.geojson")
                        .then(response => {
                            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
                            return response.json();
                        })
                        .then(function (data) {
                            console.log("GeoJSON cargado, features:", data.features.length);
                            uniqueCounter = 0;
                            defLayer = L.geoJSON(data, {
                                style: getStyle,
                                onEachFeature: function (feature, leafletLayer) {
                                    if (!feature.properties._id) {
                                        uniqueCounter++;
                                        feature.properties._id = uniqueCounter;
                                    }
                                    let popupContent = '<b>🌳 Deforestación CDMX</b><br>';
                                    popupContent += `<b>ID:</b> ${feature.properties.ID || 'N/A'}<br>`;
                                    if (feature.properties.GRIDCODE !== undefined)
                                        popupContent += `<b>GRIDCODE:</b> ${feature.properties.GRIDCODE}<br>`;
                                    if (feature.properties.HECTARES !== undefined)
                                        popupContent += `<b>Hectáreas:</b> ${feature.properties.HECTARES}<br>`;
                                    leafletLayer.bindPopup(popupContent);
                                    leafletLayer.on('click', function (e) {
                                        window.showMetadata('deforestacion_virtual', feature);
                                    });
                                    if (showIds) updateTooltips(defLayer);
                                }
                            });
                            defLayer.addTo(map);
                            loadedLayers[layerId] = defLayer;
                            // Mostrar controles de estilo
                            const styleSelect = document.getElementById('style-select');
                            const showIdsContainer = document.getElementById('show-ids-container');
                            if (styleSelect) styleSelect.style.display = 'block';
                            if (showIdsContainer) showIdsContainer.style.display = 'block';
                            try {
                                map.fitBounds(defLayer.getBounds(), { padding: [50, 50], maxZoom: 12 });
                            } catch (e) {}
                            window.showMetadata(layerId, null);
                        })
                        .catch(error => {
                            console.error("Error al cargar deforestación:", error);
                            alert("No se pudo cargar la capa de deforestación.");
                        });
                } else {
                    if (loadedLayers[layerId]) {
                        map.removeLayer(loadedLayers[layerId]);
                        delete loadedLayers[layerId];
                        defLayer = null;
                        currentStyle = 'red';
                        showIds = false;
                        const styleSelect = document.getElementById('style-select');
                        const showIdsContainer = document.getElementById('show-ids-container');
                        const showIdsCheckbox = document.getElementById('show-ids-checkbox');
                        if (styleSelect) { styleSelect.style.display = 'none'; styleSelect.value = 'red'; }
                        if (showIdsContainer) showIdsContainer.style.display = 'none';
                        if (showIdsCheckbox) showIdsCheckbox.checked = false;
                    }
                }
                return;
            }

            // ---------- OTRAS CAPAS (si las hay) ----------
            if (this.checked) {
                fetch(`/geojson/${layerId}/`)
                    .then(response => {
                        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
                        return response.json();
                    })
                    .then(data => {
                        const layer = L.geoJSON(data, {
                            onEachFeature: function (feature, leafletLayer) {
                                let popupContent = `<b>${feature.properties.name || 'Capa'}</b><br>`;
                                if (feature.properties.ID) popupContent += `<b>ID:</b> ${feature.properties.ID}<br>`;
                                leafletLayer.bindPopup(popupContent);
                                leafletLayer.on('click', function (e) {
                                    window.showMetadata(layerId, feature);
                                });
                            }
                        });
                        layer.addTo(map);
                        loadedLayers[layerId] = layer;
                        try { map.fitBounds(layer.getBounds(), { padding: [30, 30] }); } catch (e) {}
                        window.showMetadata(layerId, null);
                    })
                    .catch(error => console.error("Error al cargar capa:", error));
            } else {
                if (loadedLayers[layerId]) {
                    map.removeLayer(loadedLayers[layerId]);
                    delete loadedLayers[layerId];
                }
            }
        });
    });

    // ==========================================
    // 11. CONTROLES DE ESTILO
    // ==========================================
    const styleSelect = document.getElementById('style-select');
    const showIdsCheckbox = document.getElementById('show-ids-checkbox');

    if (styleSelect) {
        styleSelect.addEventListener('change', function () {
            currentStyle = this.value;
            if (defLayer) {
                defLayer.setStyle(getStyle);
                updateTooltips(defLayer);
            }
        });
    }
    if (showIdsCheckbox) {
        showIdsCheckbox.addEventListener('change', function () {
            showIds = this.checked;
            if (defLayer) updateTooltips(defLayer);
        });
    }

    console.log("Inicialización completa. Esperando interacción del usuario.");
});