import type { StreetViewConfig } from '../../config'

/** Redondeo suficiente para Street View (aprox. 1 cm) y URLs cortas. */
function fix (value: number): string {
  return Number(value).toFixed(7)
}

function clampAngle (value: number | undefined, fallback: number, min: number, max: number): number {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return fallback
  return Math.min(max, Math.max(min, numeric))
}

/**
 * URL oficial de Google Maps para abrir el panorama de Street View en una pestana nueva.
 * Documentacion: Google Maps URLs (`map_action=pano`).
 */
export function buildStreetViewPageUrl (lat: number, lon: number, config?: StreetViewConfig): string {
  const heading = clampAngle(config?.heading, 0, -360, 360)
  const pitch = clampAngle(config?.pitch, 0, -90, 90)
  const fov = clampAngle(config?.fov, 90, 10, 100)
  const params = new URLSearchParams({
    api: '1',
    map_action: 'pano',
    viewpoint: `${fix(lat)},${fix(lon)}`,
    heading: String(heading),
    pitch: String(pitch),
    fov: String(fov)
  })
  return `https://www.google.com/maps/@?${params.toString()}`
}

/** URL de Google Maps centrada en el punto (util como enlace de respaldo). */
export function buildGoogleMapsUrl (lat: number, lon: number): string {
  const params = new URLSearchParams({
    api: '1',
    query: `${fix(lat)},${fix(lon)}`
  })
  return `https://www.google.com/maps/search/?${params.toString()}`
}

/**
 * URL para incrustar Street View en un iframe.
 *
 * Con clave se usa la Google Maps Embed API (opcion recomendada y soportada por Google).
 * Sin clave se recurre al visor publico `output=svembed`, que funciona pero no forma parte
 * de la API publica: puede dejar de estar disponible sin aviso.
 */
export function buildStreetViewEmbedUrl (lat: number, lon: number, config?: StreetViewConfig): string {
  const heading = clampAngle(config?.heading, 0, -360, 360)
  const pitch = clampAngle(config?.pitch, 0, -90, 90)
  const fov = clampAngle(config?.fov, 90, 10, 100)
  const location = `${fix(lat)},${fix(lon)}`
  const apiKey = (config?.apiKey ?? '').trim()

  if (apiKey !== '') {
    const params = new URLSearchParams({
      key: apiKey,
      location,
      heading: String(heading),
      pitch: String(pitch),
      fov: String(fov)
    })
    return `https://www.google.com/maps/embed/v1/streetview?${params.toString()}`
  }

  const params = new URLSearchParams({
    q: '',
    layer: 'c',
    cbll: location,
    cbp: `12,${heading},0,0,${pitch}`,
    output: 'svembed'
  })
  return `https://maps.google.com/maps?${params.toString()}`
}

/**
 * URL adecuada para una ventana independiente (documento de primer nivel).
 *
 * Con clave se usa el visor incrustado de la Embed API, que ocupa toda la ventana y muestra
 * solo el panorama. Sin clave se abre Google Maps en modo panorama, que es la URL oficial
 * y no depende del punto final no documentado que se usa dentro del iframe.
 */
export function buildStreetViewWindowUrl (lat: number, lon: number, config?: StreetViewConfig): string {
  const apiKey = (config?.apiKey ?? '').trim()
  return apiKey !== ''
    ? buildStreetViewEmbedUrl(lat, lon, config)
    : buildStreetViewPageUrl(lat, lon, config)
}

/** Nombre de la ventana emergente: permite reutilizar siempre la misma. */
export const STREET_VIEW_WINDOW_NAME = 'irACoordenadasStreetView'

const DEFAULT_WINDOW_WIDTH = 900
const DEFAULT_WINDOW_HEIGHT = 600

/**
 * Abre (o reutiliza) una ventana independiente del navegador con Street View.
 *
 * Si ya hay una ventana abierta se la redirige, lo que ademas evita el bloqueo de emergentes
 * en las ubicaciones siguientes. Devuelve `null` cuando el navegador bloquea la apertura,
 * para que la interfaz pueda ofrecer una alternativa.
 */
export function openStreetViewWindow (
  url: string,
  size?: { width?: number, height?: number },
  existing?: Window | null
): Window | null {
  if (existing && !existing.closed) {
    try {
      // `location.replace` y `focus` son de los pocos miembros accesibles entre origenes.
      existing.location.replace(url)
      existing.focus()
      return existing
    } catch {
      // Si el navegador lo impide, se abre una ventana nueva mas abajo.
    }
  }

  const requestedWidth = Number(size?.width)
  const requestedHeight = Number(size?.height)
  const width = Math.max(320, Math.round(requestedWidth > 0 ? requestedWidth : DEFAULT_WINDOW_WIDTH))
  const height = Math.max(240, Math.round(requestedHeight > 0 ? requestedHeight : DEFAULT_WINDOW_HEIGHT))
  // Se centra respecto a la ventana de la aplicacion, no respecto a la pantalla completa.
  const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2))
  const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2))
  const features = `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`

  const opened = window.open(url, STREET_VIEW_WINDOW_NAME, features)
  if (opened) opened.focus()
  return opened
}

/** Abre una URL externa en una pestana nueva sin dar acceso a `window.opener`. */
export function openExternal (url: string): void {
  const opened = window.open(url, '_blank', 'noopener,noreferrer')
  if (opened) opened.opener = null
}
