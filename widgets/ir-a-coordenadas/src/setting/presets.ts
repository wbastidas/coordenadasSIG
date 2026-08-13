import type { CoordinateSystem } from '../config'

/**
 * Sistemas de referencia frecuentes en Ecuador, listos para agregar desde el panel de configuracion.
 *
 * Los WKID corresponden a los codigos EPSG reconocidos por el motor de proyeccion de ArcGIS.
 * Sistemas locales sin WKID (por ejemplo TMQ) se agregan escribiendo su WKT en el campo
 * correspondiente de cada sistema; consulte el README.
 */
export const COORDINATE_SYSTEM_PRESETS: CoordinateSystem[] = [
  {
    id: 'wgs84-utm-17s',
    label: 'WGS 84 / UTM 17S (EPSG:32717)',
    wkid: 32717,
    xLabel: 'Este (X)',
    yLabel: 'Norte (Y)',
    decimals: 2
  },
  {
    id: 'wgs84-utm-17n',
    label: 'WGS 84 / UTM 17N (EPSG:32617)',
    wkid: 32617,
    xLabel: 'Este (X)',
    yLabel: 'Norte (Y)',
    decimals: 2
  },
  {
    id: 'wgs84-utm-18s',
    label: 'WGS 84 / UTM 18S (EPSG:32718)',
    wkid: 32718,
    xLabel: 'Este (X)',
    yLabel: 'Norte (Y)',
    decimals: 2
  },
  {
    id: 'wgs84-utm-16s',
    label: 'WGS 84 / UTM 16S (EPSG:32716)',
    wkid: 32716,
    xLabel: 'Este (X)',
    yLabel: 'Norte (Y)',
    decimals: 2
  },
  {
    id: 'psad56-utm-17s',
    label: 'PSAD56 / UTM 17S (EPSG:24877)',
    wkid: 24877,
    xLabel: 'Este (X)',
    yLabel: 'Norte (Y)',
    decimals: 2
  },
  {
    id: 'psad56-utm-17n',
    label: 'PSAD56 / UTM 17N (EPSG:24817)',
    wkid: 24817,
    xLabel: 'Este (X)',
    yLabel: 'Norte (Y)',
    decimals: 2
  },
  {
    id: 'sirgas2000-utm-17s',
    label: 'SIRGAS 2000 / UTM 17S (EPSG:31977)',
    wkid: 31977,
    xLabel: 'Este (X)',
    yLabel: 'Norte (Y)',
    decimals: 2
  },
  {
    id: 'sirgas2000-utm-17n',
    label: 'SIRGAS 2000 / UTM 17N (EPSG:31971)',
    wkid: 31971,
    xLabel: 'Este (X)',
    yLabel: 'Norte (Y)',
    decimals: 2
  },
  {
    id: 'sirgas-utm-17s',
    label: 'SIRGAS / UTM 17S (EPSG:31992)',
    wkid: 31992,
    xLabel: 'Este (X)',
    yLabel: 'Norte (Y)',
    decimals: 2
  },
  {
    id: 'sirgas-utm-17n',
    label: 'SIRGAS / UTM 17N (EPSG:31986)',
    wkid: 31986,
    xLabel: 'Este (X)',
    yLabel: 'Norte (Y)',
    decimals: 2
  },
  {
    id: 'wgs84-geo',
    label: 'WGS 84 geograficas (EPSG:4326)',
    wkid: 4326,
    xLabel: 'Longitud',
    yLabel: 'Latitud',
    decimals: 6
  },
  {
    id: 'web-mercator',
    label: 'WGS 84 / Web Mercator (EPSG:3857)',
    wkid: 3857,
    xLabel: 'X',
    yLabel: 'Y',
    decimals: 2
  }
]
