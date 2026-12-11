# Usar un celular Android como GPS del camión (v2.16)

Cuando no se puede instalar el ESP32 en el camión, un celular viejo (Android 5 en adelante)
manda su ubicación a la API con la app gratuita **Traccar Client**. El mapa del panel y la app
la muestran igual que la del ESP32 (`fuente: gps`).

## 1. Instalar Traccar Client en el celular

- Android 8 o más nuevo (el celular que usamos es Android 8.0.1): instala **Traccar Client** desde
  Play Store. La API entiende el formato de la versión nueva (JSON).
- Si Play Store no la deja instalar, o el celular es Android 5 a 7: usa la **versión 7.9**
  (la última que acepta Android 5). Descarga el APK desde IzzyOnDroid (`apt.izzysoft.de`,
  busca "Traccar Client"). Activa "Orígenes desconocidos" para poder instalar el APK.

## 2. Configurarla

| Opción | Qué poner |
|---|---|
| Identificador del dispositivo | `CAMION-01` (máximo 20 caracteres; es el nombre del camión en el mapa) |
| URL del servidor | `https://truck-on-route-publico-production.up.railway.app/traccar/CLAVE_GPS` |
| Precisión de ubicación | Alta |
| Frecuencia | 10 segundos |
| Distancia / Ángulo | 0 |
| Guardar sin conexión (offline buffering) | Activado |
| Wake lock | Activado |

`CLAVE_GPS` es la misma clave que usa el ESP32 (variable `CLAVE_GPS` de Railway).
**No la escribas en este repositorio: es público.**

Después enciende **Estado del servicio**. En el registro de la app debe salir "Ubicación enviada".

## 3. Que Android no la cierre

- Al abrirla por primera vez, da permiso de ubicación **"Permitir todo el tiempo"**.
- Ajustes → Batería → Optimización de batería: pon Traccar Client en **No optimizar**
  (en Huawei: Batería → Aplicaciones protegidas).
- GPS encendido en modo "Alta precisión" y datos móviles activos.
- Deja el celular conectado al cargador del camión.

## 4. Revisar que llega

- Abre `https://…railway.app/ubicacion?camion=CAMION-01`: debe salir la latitud y la fecha reciente.
- O abre el panel `/panel` y mira el camión en el mapa.

## Cómo funciona por dentro

Ruta nueva en `api/app.js`: `GET|POST /traccar/:clave`. `api/traccar.js` traduce los datos de
Traccar (`id`, `lat`, `lon` en la dirección, o el JSON del Traccar Client nuevo) al formato de
`POST /ubicacion` y se guardan igual (memoria, historial y MySQL). La clave va en la dirección
porque Traccar Client no permite agregar el encabezado `X-Clave-GPS`.
Pruebas: `api/test/traccar.test.js`.
