# Ir a coordenadas (ArcGIS Experience Builder)

Widget para navegar el mapa hacia una ubicacion indicada de tres formas distintas, con
conversion entre sistemas de referencia y apertura de Google Street View en el punto encontrado.

## Que hace

1. **Coordenadas proyectadas (X/Y)** en el sistema que se configure. Por omision viene con los
   sistemas mas usados en Ecuador (WGS 84 / UTM 17S, UTM 17N, PSAD56 / UTM 17S y SIRGAS 2000 / UTM 17S);
   se pueden agregar, quitar o reordenar desde el panel de configuracion, e incluso definir un
   sistema propio mediante WKT.
2. **Latitud / longitud** en WGS 84, admitiendo grados decimales (`-0.180653`),
   grados/minutos/segundos (`0°10'50.4"S`) y grados/minutos decimales (`0°10.84'S`),
   con coma o punto como separador decimal y con `O` (Oeste) ademas de `W`.
3. **Texto o enlace de Google Maps**: el resultado de "Copiar coordenadas", la URL del navegador
   (`/@lat,lng,17z`), un enlace de compartir con `!3d...!4d...`, o parametros `?q=`, `&query=`,
   `&ll=`, `&viewpoint=`, entre otros.

Al ubicar el punto, el widget centra el mapa a la escala configurada, dibuja un simbolo,
abre la ventana emergente con la coordenada y muestra un panel con la conversion a
grados decimales, GMS, GM y a cada sistema configurado (con boton de copiar).

El boton **Street View** abre Google Street View en la ubicacion, ya sea en una ventana
emergente dentro de la aplicacion o en una pestana nueva del navegador.

## Instalacion

Copie la carpeta del widget dentro de sus extensiones de Experience Builder Developer Edition:

```sh
cp -r widgets/ir-a-coordenadas <ruta-a-exb>/client/your-extensions/widgets/
```

Reinicie el proceso de compilacion del cliente (`npm start` dentro de `client`). El widget
aparece como **Ir a coordenadas** en la seccion de widgets personalizados del constructor.

Probado contra la version **1.21** del SDK. Para versiones anteriores, ajuste `exbVersion`
en `manifest.json`.

## Configuracion

Toda la configuracion se edita desde el panel del constructor y se guarda en `config.json`.

| Seccion | Opcion | Descripcion |
| --- | --- | --- |
| Mapa | Widget de mapa | Mapa sobre el que actua el widget (obligatorio). |
| Modos de busqueda | `enabledModes`, `defaultMode` | Que pestanas se muestran y cual viene activa. |
| Sistemas de referencia | `coordinateSystems` | Lista de sistemas del desplegable y de la tabla de conversion. |
| Navegacion | `zoomScale` | Denominador de escala al desplazar el mapa (2500 = 1:2500). |
| Navegacion | `keepPreviousResults` | Mantiene los puntos anteriores dibujados. |
| Navegacion | `openMapPopup`, `showResultPanel` | Ventana emergente del mapa y panel de resultados. |
| Simbolo del punto | `marker` | Color, tamano y borde del punto dibujado. |
| Street View | `streetView` | Boton habilitado, modo de apertura, clave de API y encuadre. |
| Area de interes | `validation` | Rectangulo en grados usado para avisar y para desambiguar el orden. |

### Sistemas de referencia

Cada entrada de `coordinateSystems` acepta:

```json
{
  "id": "wgs84-utm-17s",
  "label": "WGS 84 / UTM 17S (EPSG:32717)",
  "wkid": 32717,
  "xLabel": "Este (X)",
  "yLabel": "Norte (Y)",
  "decimals": 2,
  "transformationWkid": 0
}
```

- `wkid`: codigo EPSG/Esri del sistema. El panel incluye una lista de sistemas frecuentes en
  Ecuador (UTM 16S/17N/17S/18S en WGS 84, PSAD56 17N/17S, SIRGAS y SIRGAS 2000 17N/17S,
  geograficas WGS 84 y Web Mercator).
- `wkt`: definicion completa del sistema, para casos sin WKID. Si esta presente, tiene
  prioridad sobre `wkid`.
- `transformationWkid`: fuerza una transformacion geografica concreta (util al trabajar con
  PSAD56, donde existe mas de una transformacion oficial hacia WGS 84). Si se deja vacio, se
  usa la que el motor de proyeccion considera predeterminada para la zona.

Para un sistema local sin WKID, como la Transversa de Mercator de Quito (TMQ), pegue su WKT en
el campo correspondiente. Un ejemplo con la parametrizacion habitual — **verifique los parametros
con el IGM antes de usarlos en produccion**, ya que existen variantes en circulacion:

```
PROJCS["TMQ",
  GEOGCS["GCS_SIRGAS",DATUM["D_SIRGAS",SPHEROID["GRS_1980",6378137.0,298.257222101]],
    PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]],
  PROJECTION["Transverse_Mercator"],
  PARAMETER["False_Easting",500000.0],
  PARAMETER["False_Northing",10000000.0],
  PARAMETER["Central_Meridian",-78.5],
  PARAMETER["Scale_Factor",1.0],
  PARAMETER["Latitude_Of_Origin",0.0],
  UNIT["Meter",1.0]]
```

### Google Street View

- **Ventana emergente dentro de la aplicacion**: con una clave de la
  [Google Maps Embed API](https://developers.google.com/maps/documentation/embed/get-started)
  se usa el punto final oficial `embed/v1/streetview`. Sin clave se recurre al visor publico
  de Google (`output=svembed`), que funciona pero no forma parte de la API documentada y
  puede dejar de estar disponible.
- **Pestana nueva del navegador**: usa las
  [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started)
  oficiales (`map_action=pano`), sin necesidad de clave.

`heading`, `pitch` y `fov` controlan el encuadre inicial del panorama.

### Area de interes

Ademas de mostrar un aviso cuando la ubicacion cae fuera del rectangulo, sirve para resolver
un caso ambiguo real: al pegar `-78.467834, -0.180653` los dos valores son latitudes validas.
Si el par tal como se escribio queda fuera del area y al invertirlo queda dentro, el widget
lo intercambia y avisa de la correccion.

## Estructura

```
ir-a-coordenadas/
  manifest.json
  config.json                              configuracion por omision
  icon.svg
  src/
    config.ts                              tipos de la configuracion
    runtime/
      widget.tsx                           interfaz y flujo de ubicacion
      utils/coordinate-parser.ts           lectura y formateo de coordenadas (logica pura)
      utils/arcgis.ts                      carga de modulos y proyeccion
      utils/street-view.ts                 construccion de URLs de Google
      translations/{default,es}.ts
    setting/
      setting.tsx                          panel de configuracion
      presets.ts                           sistemas predefinidos para Ecuador
      translations/{default,es}.ts
  tests/coordinate-parser.test.ts
```

## Pruebas

Las pruebas cubren la lectura de coordenadas (la parte con mas casos borde) y no dependen
de React ni del SDK de ArcGIS. Desde la carpeta `client` de Experience Builder:

```sh
npm test -- coordinate-parser
```

## Notas

- La conversion entre sistemas se hace en el navegador con `esri/geometry/projection`; no se
  envia ninguna coordenada a servicios externos.
- Los enlaces cortos de Google (`maps.app.goo.gl`) no se pueden resolver sin una peticion de
  red al dominio de Google, por lo que el widget pide la URL completa. Lo mismo ocurre con los
  Plus Codes.
