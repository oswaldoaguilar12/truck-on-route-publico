// Pruebas de v2.16: el celular con Traccar Client manda su ubicación a /traccar/CLAVE.
// Ejecutar con: npm test

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { crearApp } = require('../app');
const { leerTraccar } = require('../traccar');

function levantar(opciones) {
  return new Promise((listo) => {
    const s = crearApp(opciones).listen(0, () => listo({ base: `http://localhost:${s.address().port}`, cerrar: () => s.close() }));
  });
}
const temporal = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tor216-')), 'tor-datos.json');
const CLAVE = 'clave-secreta-123';

test('leerTraccar entiende el formato de Traccar Client 7 (en la dirección)', () => {
  assert.deepStrictEqual(
    leerTraccar({ id: 'CAMION-02', lat: '20.175', lon: '-98.051', speed: '0', batt: '80' }),
    { camion: 'CAMION-02', lat: 20.175, lng: -98.051, fuente: 'gps' },
  );
});

test('leerTraccar entiende el JSON de Traccar Client nuevo', () => {
  const cuerpo = { device_id: 'CAMION-02', location: { coords: { latitude: 20.17, longitude: -98.05 } } };
  assert.deepStrictEqual(leerTraccar({}, cuerpo), { camion: 'CAMION-02', lat: 20.17, lng: -98.05, fuente: 'gps' });
});

test('leerTraccar entiende location=lat,lon', () => {
  assert.deepStrictEqual(leerTraccar({ deviceid: 'CAMION-02', location: '20.1,-98.2' }), { camion: 'CAMION-02', lat: 20.1, lng: -98.2, fuente: 'gps' });
});

test('leerTraccar devuelve null si falta algo', () => {
  assert.strictEqual(leerTraccar({ id: 'CAMION-02', lat: '20.1' }), null);
  assert.strictEqual(leerTraccar({ lat: '20.1', lon: '-98' }), null);
});

test('POST /traccar/CLAVE guarda la ubicación y el mapa la ve en /ubicacion', async () => {
  const { base, cerrar } = await levantar({ archivoDatos: temporal(), claveGps: CLAVE });
  try {
    const r = await fetch(`${base}/traccar/${CLAVE}?id=CAMION-02&lat=20.175&lon=-98.051&timestamp=1765400000`, { method: 'POST' });
    assert.strictEqual(r.status, 200);
    const u = await (await fetch(`${base}/ubicacion?camion=CAMION-02`)).json();
    assert.strictEqual(u.lat, 20.175);
    assert.strictEqual(u.lng, -98.051);
    assert.strictEqual(u.fuente, 'gps');
    const camiones = await (await fetch(`${base}/camiones`)).json();
    assert.ok(camiones.some((c) => c.camion === 'CAMION-02' && c.enLinea));
  } finally { cerrar(); }
});

test('GET y JSON también funcionan en /traccar/CLAVE', async () => {
  const { base, cerrar } = await levantar({ archivoDatos: temporal(), claveGps: CLAVE });
  try {
    assert.strictEqual((await fetch(`${base}/traccar/${CLAVE}?id=CAMION-02&lat=20.1&lon=-98.0`)).status, 200);
    const r = await fetch(`${base}/traccar/${CLAVE}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device_id: 'CAMION-02', location: { coords: { latitude: 20.2, longitude: -98.1 } } }),
    });
    assert.strictEqual(r.status, 200);
    const h = await (await fetch(`${base}/ubicacion/historial?camion=CAMION-02`)).json();
    assert.strictEqual(h.length, 2);
  } finally { cerrar(); }
});

test('/traccar con clave incorrecta o datos malos se rechaza', async () => {
  const { base, cerrar } = await levantar({ archivoDatos: temporal(), claveGps: CLAVE });
  try {
    assert.strictEqual((await fetch(`${base}/traccar/otra?id=CAMION-02&lat=20.1&lon=-98`, { method: 'POST' })).status, 401);
    assert.strictEqual((await fetch(`${base}/traccar/${CLAVE}?id=CAMION-02&lat=200&lon=-98`, { method: 'POST' })).status, 400);
    assert.strictEqual((await fetch(`${base}/traccar/${CLAVE}?lat=20&lon=-98`, { method: 'POST' })).status, 400);
    assert.strictEqual((await fetch(`${base}/ubicacion?camion=CAMION-02`)).status, 404);
  } finally { cerrar(); }
});
