// Traduccion al espanol.
//
// Los archivos de un locale se cargan en tiempo de ejecucion con SystemJS, no a traves
// del grafo de modulos de webpack: ningun codigo los importa. Por eso deben ser .js con
// formato System.register (igual que el ejemplo oficial del SDK) y no .ts con
// "export default": un .ts que nadie importa nunca se compila, el cargador no lo
// encuentra y el widget falla al leer _widgetLabel de un modulo nulo.
System.register([], function (_export) {return {execute: function () {_export({
  _widgetLabel: 'Ir a coordenadas',

  modeProjected: 'X / Y',
  modeLatLon: 'Lat / Lon',
  modeGoogleMaps: 'Google Maps',

  coordinateSystem: 'Sistema de referencia',
  easting: 'Este (X)',
  northing: 'Norte (Y)',
  latitude: 'Latitud',
  longitude: 'Longitud',
  googleMapsText: 'Texto o enlace de Google Maps',

  projectedHint: 'Escriba las coordenadas en el sistema seleccionado. Puede usar coma o punto como separador decimal.',
  latLonHint: 'Admite grados decimales (-0,180653), grados/minutos/segundos (0°10\'50.4"S) y grados/minutos decimales (0°10.84\'S).',
  googleMapsHint: 'Pegue el resultado de "Copiar coordenadas", la URL del navegador o un enlace de compartir de Google Maps.',

  goToLocation: 'Ir',
  locating: 'Ubicando...',
  clear: 'Limpiar',
  close: 'Cerrar',
  copy: 'Copiar',
  streetView: 'Street View',
  streetViewTitle: 'Google Street View',
  streetViewTooltip: 'Abrir Google Street View en el punto ubicado',
  openInGoogleMaps: 'Abrir en Google Maps',
  openInGoogleStreetView: 'Abrir en Google Street View',

  resultTitle: 'Punto ubicado',
  decimalDegrees: 'Grados decimales',
  dms: 'Grados, minutos, segundos',
  ddm: 'Grados, minutos decimales',
  popupTitle: 'Coordenada ubicada',

  selectMapHint: 'Seleccione un widget de mapa en la configuracion del widget.',
  infoSwapped: 'Los valores se leyeron en orden inverso (longitud primero) y se intercambiaron.',
  warningOutsideExtent: 'La ubicacion esta fuera del area de interes ({area}).',
  warningPopupBlocked: 'El navegador bloqueo la ventana de Street View. Permita las ventanas emergentes para este sitio o use el boton de abajo.',

  errorEmptyInput: 'Ingrese una coordenada antes de continuar.',
  errorNoMap: 'El mapa aun no esta listo. Intente nuevamente en unos segundos.',
  errorNoCoordinateSystem: 'No hay ningun sistema de referencia configurado. Agregue uno en la configuracion del widget.',
  errorXYFormat: 'Los valores X/Y no son numeros validos.',
  errorLatLonFormat: 'No se pudo leer la latitud/longitud. Revise el formato.',
  errorLatitudeRange: 'La latitud debe estar entre -90 y 90 grados.',
  errorLongitudeRange: 'La longitud debe estar entre -180 y 180 grados.',
  errorGoogleFormat: 'No se encontraron coordenadas en ese texto. Pegue la URL o las coordenadas copiadas de Google Maps.',
  errorShortLink: 'Los enlaces cortos (maps.app.goo.gl) no se pueden resolver. Abra el enlace y copie la URL completa del navegador.',
  errorPlusCode: 'Los Plus Codes no estan admitidos. Use las coordenadas o la URL completa.',
  errorProjection: 'No se pudo proyectar la coordenada. Revise el sistema de referencia configurado.',
  errorProjectionSystem: 'No se pudo calcular'
})}}});
