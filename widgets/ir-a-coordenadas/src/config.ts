import type { ImmutableObject, ImmutableArray } from 'seamless-immutable'

/** Modos de entrada disponibles en el runtime. */
export enum InputMode {
  /** Coordenadas proyectadas X/Y en el sistema de referencia configurado. */
  Projected = 'projected',
  /** Latitud / longitud en WGS 84 (decimal, GMS o GM). */
  LatLon = 'latlon',
  /** Texto o enlace copiado desde Google Maps. */
  GoogleMaps = 'googleMaps'
}

/** Como se muestra Google Street View. */
export enum StreetViewMode {
  /** Abre una ventana emergente independiente del navegador, sin tapar la aplicacion. */
  PopupWindow = 'popupWindow',
  /** Abre Google Maps en una pestana nueva del navegador. */
  NewTab = 'newTab',
  /** Abre un popup (modal) dentro de la aplicacion con Street View embebido. */
  Modal = 'modal'
}

/**
 * Un sistema de referencia seleccionable en el modo "coordenadas proyectadas".
 * Se identifica por `wkid` o, para sistemas no estandar (por ejemplo TMQ), por `wkt`.
 */
export interface CoordinateSystem {
  /** Identificador interno estable, usado para recordar la seleccion. */
  id: string
  /** Etiqueta visible en el desplegable. */
  label: string
  /** WKID del sistema (por ejemplo 32717). Se ignora si se define `wkt`. */
  wkid?: number
  /** WKT del sistema, para sistemas sin WKID (por ejemplo TMQ). Tiene prioridad sobre `wkid`. */
  wkt?: string
  /** Etiqueta del campo X (por ejemplo "Este (X)"). */
  xLabel?: string
  /** Etiqueta del campo Y (por ejemplo "Norte (Y)"). */
  yLabel?: string
  /** Decimales usados al mostrar coordenadas de este sistema. */
  decimals?: number
  /** WKID de la transformacion geografica a usar (opcional; si se omite se usa la predeterminada). */
  transformationWkid?: number
}

export interface MarkerConfig {
  color: string
  size: number
  outlineColor: string
  outlineWidth: number
}

export interface StreetViewConfig {
  enabled: boolean
  mode: StreetViewMode
  /** Abre Street View automaticamente al ubicar un punto, sin pulsar el boton. */
  autoOpen: boolean
  /** Clave de la Google Maps Embed API. Opcional: sin clave se usa el visor publico de Google. */
  apiKey: string
  heading: number
  pitch: number
  fov: number
  /** Tamano inicial de la ventana independiente, en pixeles. */
  windowWidth: number
  windowHeight: number
}

/** Rectangulo en grados decimales WGS 84 usado para avisar de coordenadas fuera del area de interes. */
export interface ExtentConfig {
  xmin: number
  ymin: number
  xmax: number
  ymax: number
}

export interface ValidationConfig {
  /** Muestra un aviso (no bloquea) cuando la ubicacion cae fuera del rectangulo. */
  warnOutsideExtent: boolean
  extent: ExtentConfig
  /** Nombre del area de interes, usado en el mensaje de aviso. */
  extentLabel: string
}

export interface Config {
  coordinateSystems: CoordinateSystem[]
  defaultCoordinateSystemId: string
  enabledModes: InputMode[]
  defaultMode: InputMode
  /** Escala a la que se acerca el mapa al ubicar un punto. */
  zoomScale: number
  /** Mantiene los puntos anteriores en el mapa en lugar de reemplazarlos. */
  keepPreviousResults: boolean
  /** Abre automaticamente la ventana emergente del mapa sobre el punto. */
  openMapPopup: boolean
  /** Muestra el panel de resultados con la conversion a todos los sistemas configurados. */
  showResultPanel: boolean
  marker: MarkerConfig
  streetView: StreetViewConfig
  validation: ValidationConfig
}

export type IMCoordinateSystem = ImmutableObject<CoordinateSystem>
export type IMCoordinateSystems = ImmutableArray<CoordinateSystem>
export type IMConfig = ImmutableObject<Config>
