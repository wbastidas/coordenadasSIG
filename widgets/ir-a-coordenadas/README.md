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

El boton **Street View** abre Google Street View en la ubicacion. Por omision lo hace en una
**ventana emergente independiente del navegador**, que no tapa la aplicacion y permite seguir
usando el mapa mientras se mira el panorama.

## Instalacion paso a paso

### 1. Comprobar la version de Experience Builder

El widget declara `"exbVersion": "1.21.0"`. **Si su instalacion es de otra version, el
constructor puede no cargarlo.** Consulte el campo `version` de `client/package.json` en su
instalacion de Experience Builder y, si no es 1.21.0, edite `exbVersion` en
[`manifest.json`](manifest.json) para que coincida:

```sh
grep '"version"' <ruta-a-exb>/client/package.json | head -1
```

El widget no usa APIs introducidas despues de 1.10, asi que funciona igual con versiones
anteriores una vez ajustado ese numero.

En cuanto al ArcGIS Maps SDK que trae cada version de Experience Builder, el widget detecta en
tiempo de ejecucion cual de las dos APIs de proyeccion esta disponible: usa
`esri/geometry/operators/projectOperator` (SDK 4.32 y posteriores, incluida la serie 5.x) y
recurre a `esri/geometry/projection` en instalaciones con un SDK anterior a 4.32.

### 2. Colocar la carpeta en el sitio correcto

La carpeta del widget debe quedar **directamente** bajo `client/your-extensions/widgets/`, con
`manifest.json` en su raiz:

```sh
cp -r widgets/ir-a-coordenadas <ruta-a-exb>/client/your-extensions/widgets/
```

Compruebe que esta ruta existe; si no, el constructor no lo detectara:

```sh
ls <ruta-a-exb>/client/your-extensions/widgets/ir-a-coordenadas/manifest.json
```

> **Error frecuente**: clonar este repositorio completo dentro de `your-extensions/`. Eso deja
> el widget en `your-extensions/coordenadasSIG/widgets/ir-a-coordenadas`, un nivel mas abajo de
> lo que se explora, y no aparecera. Si prefiere clonar el repositorio entero, hagalo como
> repositorio de extensiones, es decir dentro de `client/` y no dentro de `your-extensions/`
> (igual que el repositorio de ejemplos oficial, que se clona en `client/sdk-sample`).

### 3. Reiniciar la compilacion del cliente

Experience Builder explora las extensiones **al arrancar**: un widget agregado con el proceso
en marcha no aparece hasta reiniciarlo.

```sh
cd <ruta-a-exb>/client
# detenga el proceso en marcha con Ctrl+C
npm start
```

Espere a que la consola muestre la compilacion terminada sin errores. Si aparece algun error de
TypeScript o de webpack referido a `ir-a-coordenadas`, ese es el motivo por el que el widget no
carga: el mensaje indica el archivo y la linea.

### 4. Agregar el widget a la experiencia

1. Abra el constructor (`https://localhost:3001`) y cree o abra una experiencia.
2. Agregue primero un **widget de Mapa** a la pagina y asignele un mapa web.
3. En el panel de widgets, seccion de widgets **personalizados**, arrastre **Ir a coordenadas**
   a la pagina.

Mientras no tenga un mapa asignado, el widget muestra el aviso "Seleccione un widget de mapa en
la configuracion del widget": es lo esperado, no un error.

### 5. Configurarlo

Con el widget seleccionado, en el panel de configuracion:

1. **Mapa**: elija el widget de mapa de la pagina. Este paso es obligatorio.
2. **Sistemas de referencia**: quite los que no use y agregue los que necesite.
3. **Google Street View**: elija el modo de apertura y, si va a usar la ventana emergente
   dentro de la aplicacion, considere poner una clave de la Embed API.

### 6. Comprobar que funciona

En el modo **Lat / Lon** escriba `-0.180653` y `-78.467834` y pulse **Ir**: el mapa debe
centrarse en el centro historico de Quito. El panel de resultados mostrara, para
WGS 84 / UTM 17S, aproximadamente `781857.67, 9980012.77`; si escribe esos mismos valores en el
modo **X / Y** debe caer en el mismo punto. Que ambos coincidan confirma que el motor de
proyeccion esta trabajando bien.

## Solucion de problemas

| Sintoma | Causa habitual |
| --- | --- |
| No aparece en la lista de widgets del constructor | La carpeta no esta en `client/your-extensions/widgets/<widget>/` con `manifest.json` en su raiz, o no se reinicio `npm start`. |
| Aparece pero no carga, o queda en blanco | Error de compilacion. Revise la consola donde corre `npm start` y la consola del navegador (F12). |
| Se ve pero no responde al pulsar "Ir" | Falta asignar el widget de mapa en la configuracion. |
| El boton de Street View no abre nada | El navegador bloqueo la ventana emergente; permitala para el sitio o cambie el modo a "pestana nueva". |
| Las coordenadas caen en otro lugar | Sistema de referencia equivocado, o X e Y invertidos. Verifique con el punto de prueba de Quito del paso 6. |
| `TypeError: Cannot read properties of null (reading '_widgetLabel')` al arrastrarlo a la pagina | El archivo de traduccion del idioma activo no se pudo cargar. Vea la nota sobre el formato de las traducciones mas abajo. |
| `404` de `esri/geometry/projection.js` al buscar una coordenada | Version del widget anterior a esta. Ese modulo se elimino en el ArcGIS Maps SDK 5; actualice el widget, que ya usa la API de operadores. |

Como salida rapida, si el error de `_widgetLabel` persiste, deje el widget solo en ingles:
quite `"es"` de `translatedLocales` en `manifest.json` y borre los archivos `es.js`. La
interfaz pasa a mostrarse en ingles, pero la carga queda garantizada.

## Nota sobre los archivos de traduccion

Los dos tipos de archivo de traduccion **no** tienen el mismo formato, y confundirlos impide
que el widget cargue:

- `translations/default.ts` es un modulo TypeScript normal (`export default { ... }`). El codigo
  lo importa, asi que webpack lo compila junto con el resto del widget.
- `translations/<locale>.js` (por ejemplo `es.js`) **debe ser JavaScript en formato SystemJS**:

  ```js
  System.register([], function (_export) {return {execute: function () {_export({
    _widgetLabel: 'Ir a coordenadas'
  })}}});
  ```

  Ningun modulo importa estos archivos: los carga el propio Experience Builder en tiempo de
  ejecucion cuando el idioma de la aplicacion lo requiere. Un `.ts` que nadie importa nunca se
  compila, el cargador no lo encuentra, recibe `null` y el widget falla al leer `_widgetLabel`.
  Es el mismo formato que usa el ejemplo `translation` del SDK oficial.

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
| Street View | `streetView` | Boton habilitado, modo de apertura, apertura automatica, tamano de ventana, clave de API y encuadre. |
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

Hay tres formas de abrirlo (`streetView.mode`):

- **Ventana independiente del navegador** (`popupWindow`, predeterminada): abre una ventana
  emergente aparte, con el tamano configurado en `windowWidth` / `windowHeight`, que deja la
  aplicacion y el mapa completamente visibles. Se reutiliza siempre **la misma ventana**: al
  ubicar un punto nuevo, la ventana ya abierta se actualiza sola y pasa a mostrar el panorama
  del punto nuevo, sin abrir ventanas adicionales ni volver a chocar con el bloqueador de
  emergentes.
- **Ventana emergente dentro de la aplicacion** (`modal`): un modal con el panorama incrustado.
- **Pestana nueva del navegador** (`newTab`).

Con una clave de la
[Google Maps Embed API](https://developers.google.com/maps/documentation/embed/get-started)
se usa el punto final oficial `embed/v1/streetview`. Sin clave, la ventana independiente y la
pestana nueva usan las
[Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started)
oficiales (`map_action=pano`), y el modal recurre al visor publico de Google
(`output=svembed`), que funciona pero no forma parte de la API documentada.

`heading`, `pitch` y `fov` controlan el encuadre inicial del panorama.

Con **`autoOpen`** activado, Street View se abre solo al ubicar cada punto, sin pulsar el boton.
Tenga en cuenta que los navegadores bloquean las ventanas emergentes que no nacen de un clic
directo: la primera apertura automatica puede quedar bloqueada hasta que se permitan las
ventanas emergentes para el sitio. Cuando eso ocurre, el widget lo avisa y ofrece un boton
para abrir el panorama manualmente.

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
      translations/default.ts, es.js
    setting/
      setting.tsx                          panel de configuracion
      presets.ts                           sistemas predefinidos para Ecuador
      translations/default.ts, es.js
  tests/
    coordinate-parser.test.ts
    street-view.test.ts
```

## Pruebas

Las pruebas cubren la lectura de coordenadas (la parte con mas casos borde) y la construccion
de las URL de Google; no dependen de React ni del SDK de ArcGIS. Desde la carpeta `client` de
Experience Builder:

```sh
npm test -- ir-a-coordenadas
```

## Notas

- La conversion entre sistemas se hace en el navegador, con la API de proyeccion que exponga el
  SDK instalado; no se envia ninguna coordenada a servicios externos.
- Los enlaces cortos de Google (`maps.app.goo.gl`) no se pueden resolver sin una peticion de
  red al dominio de Google, por lo que el widget pide la URL completa. Lo mismo ocurre con los
  Plus Codes.
