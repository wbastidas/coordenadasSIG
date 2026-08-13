// Traduccion al espanol.
//
// Los archivos de un locale se cargan en tiempo de ejecucion con SystemJS, no a traves
// del grafo de modulos de webpack: ningun codigo los importa. Por eso deben ser .js con
// formato System.register (igual que el ejemplo oficial del SDK) y no .ts con
// "export default": un .ts que nadie importa nunca se compila, el cargador no lo
// encuentra y el widget falla al leer _widgetLabel de un modulo nulo.
System.register([], function (_export) {return {execute: function () {_export({
  sectionMap: 'Mapa',
  sectionModes: 'Modos de busqueda',
  sectionCoordinateSystems: 'Sistemas de referencia',
  sectionNavigation: 'Navegacion',
  sectionMarker: 'Simbolo del punto',
  sectionStreetView: 'Google Street View',
  sectionValidation: 'Area de interes',

  mode_projected: 'Coordenadas proyectadas (X/Y)',
  mode_latlon: 'Latitud / longitud',
  mode_googleMaps: 'Texto o enlace de Google Maps',
  defaultMode: 'Modo predeterminado',

  coordinateSystemsHint: 'Estos sistemas aparecen en el desplegable del widget y se usan para convertir el punto ubicado.',
  addSystem: 'Agregar sistema',
  choosePreset: 'Elija un sistema...',
  defaultCoordinateSystem: 'Sistema predeterminado',
  systemLabel: 'Etiqueta',
  systemWkid: 'WKID',
  systemDecimals: 'Decimales',
  systemXLabel: 'Etiqueta del campo X',
  systemYLabel: 'Etiqueta del campo Y',
  systemTransformation: 'Transformacion geografica (WKID)',
  systemTransformationPlaceholder: 'Opcional',
  systemWkt: 'WKT personalizado',
  systemWktPlaceholder: 'PROJCS["...", ...]',
  systemWktHint: 'Solo para sistemas sin WKID (por ejemplo TMQ). Si se completa, tiene prioridad sobre el WKID.',
  moveUp: 'Subir',
  moveDown: 'Bajar',
  remove: 'Quitar',

  zoomScale: 'Escala de acercamiento',
  zoomScaleHint: 'Denominador de escala al desplazar el mapa al punto (por ejemplo 2500 = 1:2500).',
  keepPreviousResults: 'Mantener los puntos anteriores',
  openMapPopup: 'Abrir la ventana emergente del mapa',
  showResultPanel: 'Mostrar el panel de resultados',

  markerColor: 'Color de relleno',
  markerSize: 'Tamano (px)',
  markerOutlineColor: 'Color del borde',
  markerOutlineWidth: 'Grosor del borde',

  streetViewEnabled: 'Habilitar el boton de Street View',
  streetViewMode: 'Abrir como',
  streetViewModePopupWindow: 'Ventana independiente del navegador',
  streetViewModeModal: 'Ventana emergente dentro de la aplicacion',
  streetViewModeNewTab: 'Pestana nueva del navegador',
  streetViewAutoOpen: 'Abrir automaticamente al ubicar',
  streetViewWindowSize: 'Tamano de la ventana (px)',
  streetViewWindowWidth: 'Ancho',
  streetViewWindowHeight: 'Alto',
  streetViewPopupHint: 'Se reutiliza la misma ventana en cada busqueda. El navegador puede bloquear la primera hasta que se permitan las ventanas emergentes para este sitio.',
  streetViewApiKey: 'Clave de Google Maps Embed API',
  streetViewApiKeyPlaceholder: 'Opcional',
  streetViewApiKeyHint: 'Recomendada. Con clave se usa el visor oficial de la Embed API; sin ella se abre Google Maps en modo panorama (ventana) o se incrusta el visor publico (emergente en la aplicacion).',
  streetViewHeading: 'Orientacion (heading)',
  streetViewPitch: 'Inclinacion (pitch)',
  streetViewFov: 'Campo de vision (fov)',

  warnOutsideExtent: 'Avisar cuando este fuera del area',
  extentLabel: 'Nombre del area',
  extentHint: 'Rectangulo en grados decimales (WGS 84).',
  extent_xmin: 'Lon min',
  extent_ymin: 'Lat min',
  extent_xmax: 'Lon max',
  extent_ymax: 'Lat max'
})}}});
