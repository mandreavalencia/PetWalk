export const mapaHtml = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css" />
<style>
  html, body, #map { height: 100%; margin: 0; padding: 0; }
  #map { background: #DCEBE5; }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js"></script>
<script>
  var map = L.map('map').setView([4.5, -74], 5);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  var primero = true;
  var linea = L.polyline([], { color: '#2E7D6E', weight: 5 }).addTo(map);
  var inicio = null, fin = null, actual = null;

  function punto(color) {
    return L.divIcon({
      className: '',
      html: '<div style="width:18px;height:18px;border-radius:50%;background:' + color + ';border:3px solid #fff;box-shadow:0 0 4px rgba(0,0,0,0.5);"></div>',
      iconSize: [18, 18],
      iconAnchor: [9, 9]
    });
  }

  function etiqueta(texto) {
    return { permanent: true, direction: 'top', offset: [0, -8] };
  }

  window.actualizar = function (ruta, modo) {
    var pts = ruta.map(function (p) { return [p.latitude, p.longitude]; });
    linea.setLatLngs(pts);
    if (!pts.length) return;
    var ult = pts[pts.length - 1];

    // Punto donde comienza el paseo
    if (!inicio) inicio = L.marker(pts[0], { icon: punto('#27AE60') }).addTo(map).bindTooltip('Inicio', etiqueta());
    else inicio.setLatLng(pts[0]);

    if (modo === 'vivo') {
      // Ubicación actual del paseador
      if (fin) { map.removeLayer(fin); fin = null; }
      if (!actual) actual = L.marker(ult, { icon: punto('#2A7DE1') }).addTo(map).bindTooltip('Paseador', etiqueta());
      else actual.setLatLng(ult);
      if (primero) { map.setView(ult, 17); primero = false; }
      else { map.panTo(ult); }
    } else {
      // Paseo terminado: ruta completa y punto final
      if (actual) { map.removeLayer(actual); actual = null; }
      if (pts.length > 1) {
        if (!fin) fin = L.marker(ult, { icon: punto('#C0392B') }).addTo(map).bindTooltip('Fin', etiqueta());
        else fin.setLatLng(ult);
        map.fitBounds(L.latLngBounds(pts), { padding: [40, 40] });
      } else {
        map.setView(pts[0], 17);
      }
    }
  };
</script>
</body>
</html>`;