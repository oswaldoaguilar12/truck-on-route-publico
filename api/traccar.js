// Traduce lo que manda la app Traccar Client (protocolo OsmAnd) al formato de POST /ubicacion.
// Es una función pura, igual que validar.js, para poder probarla sin Express.
//
// Traccar Client 7.x (Android 5 en adelante) manda los datos en la dirección:
//   ?id=CAMION-01&lat=20.17&lon=-98.05&timestamp=...&speed=...&batt=...
// Traccar Client 9.x (el nuevo) manda JSON:
//   { "device_id": "CAMION-01", "location": { "coords": { "latitude": 20.17, "longitude": -98.05 } } }
//
// Devuelve { camion, lat, lng, fuente: 'gps' } o null si no vienen id, lat y lon.

function aNumero(valor) {
  if (valor === undefined || valor === null || valor === '') return NaN;
  return Number(valor);
}

function leerTraccar(query = {}, cuerpo = {}) {
  const q = { ...(cuerpo && typeof cuerpo === 'object' ? cuerpo : {}), ...query };

  // Formato JSON del Traccar Client nuevo
  const coords = q.location?.coords;
  const id = q.id ?? q.deviceid ?? q.device_id;
  // Algunos envían location=lat,lon en un solo texto
  const partes = typeof q.location === 'string' ? q.location.split(',') : [];
  const lat = aNumero(coords ? coords.latitude : (q.lat ?? partes[0]));
  const lng = aNumero(coords ? coords.longitude : (q.lon ?? q.lng ?? partes[1]));

  if (id === undefined || id === null || id === '' || Number.isNaN(lat) || Number.isNaN(lng)) return null;
  // validar.js revisa los rangos de lat/lng y el largo del id
  return { camion: String(id), lat, lng, fuente: 'gps' };
}

module.exports = { leerTraccar };
