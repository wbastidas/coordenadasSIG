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

/** Abre una URL externa en una pestana nueva sin dar acceso a `window.opener`. */
export function openExternal (url: string): void {
  const opened = window.open(url, '_blank', 'noopener,noreferrer')
  if (opened) opened.opener = null
}
