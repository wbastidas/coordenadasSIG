export default {
  _widgetLabel: 'Go to coordinates',

  modeProjected: 'X / Y',
  modeLatLon: 'Lat / Lon',
  modeGoogleMaps: 'Google Maps',

  coordinateSystem: 'Coordinate system',
  easting: 'Easting (X)',
  northing: 'Northing (Y)',
  latitude: 'Latitude',
  longitude: 'Longitude',
  googleMapsText: 'Google Maps text or link',

  projectedHint: 'Enter the coordinates in the selected system. A comma or a dot may be used as the decimal separator.',
  latLonHint: 'Accepts decimal degrees (-0.180653), degrees/minutes/seconds (0°10\'50.4"S) and degrees/decimal minutes (0°10.84\'S).',
  googleMapsHint: 'Paste the result of "Copy coordinates", the browser URL, or a Google Maps share link.',

  goToLocation: 'Go',
  locating: 'Locating...',
  clear: 'Clear',
  close: 'Close',
  copy: 'Copy',
  streetView: 'Street View',
  streetViewTitle: 'Google Street View',
  streetViewTooltip: 'Open Google Street View at the located point',
  openInGoogleMaps: 'Open in Google Maps',
  openInGoogleStreetView: 'Open in Google Street View',

  resultTitle: 'Located point',
  decimalDegrees: 'Decimal degrees',
  dms: 'Degrees, minutes, seconds',
  ddm: 'Degrees, decimal minutes',
  popupTitle: 'Located coordinate',

  selectMapHint: 'Select a map widget in the widget settings.',
  infoSwapped: 'The values were read in reverse order (longitude first) and were swapped.',
  warningOutsideExtent: 'The location falls outside the area of interest ({area}).',
  warningPopupBlocked: 'The browser blocked the Street View window. Allow pop-ups for this site, or use the button below.',

  errorEmptyInput: 'Enter a coordinate before continuing.',
  errorNoMap: 'The map is not ready yet. Please try again in a moment.',
  errorNoCoordinateSystem: 'No coordinate system is configured. Add one in the widget settings.',
  errorXYFormat: 'The X/Y values are not valid numbers.',
  errorLatLonFormat: 'The latitude/longitude could not be read. Check the format.',
  errorLatitudeRange: 'The latitude must be between -90 and 90 degrees.',
  errorLongitudeRange: 'The longitude must be between -180 and 180 degrees.',
  errorGoogleFormat: 'No coordinates were found in that text. Paste the URL or the coordinates copied from Google Maps.',
  errorShortLink: 'Short links (maps.app.goo.gl) cannot be resolved. Open the link and copy the full URL from the browser.',
  errorPlusCode: 'Plus Codes are not supported. Use the coordinates or the full URL.',
  errorProjection: 'The coordinate could not be projected. Check the configured coordinate system.',
  errorProjectionSystem: 'Could not be calculated'
}
