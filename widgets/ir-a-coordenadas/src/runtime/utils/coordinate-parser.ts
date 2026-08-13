/**
 * Utilidades de interpretacion de coordenadas escritas por el usuario.
 *
 * Todo lo que hay en este archivo es logica pura (sin React ni ArcGIS), para poder
 * probarlo con pruebas unitarias y reutilizarlo desde el runtime y desde el setting.
 */

/** Hemisferios que implican un valor negativo. La "O" es "Oeste" en espanol. */
export const NEGATIVE_HEMISPHERES = ['S', 'W', 'O']
const LATITUDE_HEMISPHERES = ['N', 'S']
const LONGITUDE_HEMISPHERES = ['E', 'W', 'O']

export interface Angle {
  /** Valor en grados decimales, con signo ya aplicado. */
  value: number
  /** Hemisferio detectado (N, S, E, W u O), o null si no se indico. */
  hemisphere: string | null
  /** Cuantos componentes se leyeron: 1 = grados, 2 = grados/minutos, 3 = grados/minutos/segundos. */
  parts: number
}

export interface ParseSuccess {
  ok: true
  lat: number
  lon: number
  /** Regla que reconocio el texto; util para depurar y para mostrar la procedencia. */
  matchedBy: string
  /** true si se intercambio el orden porque el primer valor no podia ser una latitud. */
  swapped?: boolean
}

export interface ParseFailure {
  ok: false
  /** Clave de traduccion del mensaje de error. */
  errorKey: string
}

export type ParseResult = ParseSuccess | ParseFailure

/** Rectangulo en grados decimales WGS 84. */
export interface Extent {
  xmin: number
  ymin: number
  xmax: number
  ymax: number
}

export interface ParseOptions {
  /**
   * Area de interes. Solo se usa para desambiguar el orden: si el par leido cae fuera
   * del area pero al invertirlo cae dentro, se asume que venia como longitud/latitud.
   */
  extent?: Extent | null
}

/**
 * Convierte a numero un texto que puede venir con separadores locales.
 *
 * Reglas: si aparecen coma y punto, el ultimo en aparecer es el separador decimal;
 * si solo hay comas (o solo puntos) y hay mas de uno, se tratan como separadores de miles;
 * una unica coma se interpreta como separador decimal ("-0,180653").
 */
export function parseNumber (raw: string | number): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null
  if (raw === null || raw === undefined) return null

  let text = String(raw).trim().replace(/[\s\u00A0\u2007\u202F]/g, '')
  if (text === '') return null

  const sign = /^[+-]/.test(text) ? text[0] : ''
  let body = sign ? text.slice(1) : text

  const commas = (body.match(/,/g) ?? []).length
  const dots = (body.match(/\./g) ?? []).length

  if (commas > 0 && dots > 0) {
    if (body.lastIndexOf('.') > body.lastIndexOf(',')) {
      body = body.replace(/,/g, '')
    } else {
      body = body.replace(/\./g, '').replace(/,/g, '.')
    }
  } else if (commas > 1) {
    body = body.replace(/,/g, '')
  } else if (commas === 1) {
    body = body.replace(',', '.')
  } else if (dots > 1) {
    body = body.replace(/\./g, '')
  }

  text = sign + body
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(text)) return null

  const value = Number(text)
  return Number.isFinite(value) ? value : null
}

/** Normaliza comillas tipograficas, simbolos de grado y espacios raros. */
function normalizeSymbols (raw: string): string {
  return String(raw)
    .replace(/[\u00A0\u2007\u202F]/g, ' ')
    .replace(/[\u2032\u2019\u02B9`\u00B4]/g, "'")
    .replace(/[\u2033\u201C\u201D\u02BA]/g, '"')
    .replace(/''/g, '"')
    .replace(/[\u00BA\u00B0\u02DA]/g, '\u00B0')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Interpreta un angulo suelto en grados decimales, grados/minutos o grados/minutos/segundos.
 * Acepta el hemisferio al inicio o al final ("W 78 28 4.2", "78°28'04.2\"W").
 */
export function parseAngle (raw: string): Angle | null {
  if (raw === null || raw === undefined) return null

  let text = normalizeSymbols(raw)
  if (text === '') return null

  let hemisphere: string | null = null
  const leading = text.match(/^([NSEWOnsewo])[\s\u00B0]*/)
  if (leading) {
    hemisphere = leading[1].toUpperCase()
    text = text.slice(leading[0].length).trim()
  }
  const trailing = text.match(/[\s]*([NSEWOnsewo])$/)
  if (trailing) {
    if (hemisphere) return null // no puede haber hemisferio al inicio y al final
    hemisphere = trailing[1].toUpperCase()
    text = text.slice(0, text.length - trailing[0].length).trim()
  }

  const cleaned = text.replace(/[\u00B0'":]/g, ' ').replace(/\s+/g, ' ').trim()
  if (cleaned === '' || !/^[-+0-9.,\s]+$/.test(cleaned)) return null

  const tokens = cleaned.split(' ').filter(token => token !== '')
  if (tokens.length === 0 || tokens.length > 3) return null

  const numbers: number[] = []
  for (const token of tokens) {
    const value = parseNumber(token)
    if (value === null) return null
    numbers.push(value)
  }

  const degrees = numbers[0]
  const minutes = numbers.length > 1 ? numbers[1] : 0
  const seconds = numbers.length > 2 ? numbers[2] : 0

  // Solo el ultimo componente puede tener decimales, y minutos/segundos no llevan signo.
  if (numbers.length > 1 && !Number.isInteger(degrees)) return null
  if (numbers.length > 2 && !Number.isInteger(minutes)) return null
  if (minutes < 0 || minutes >= 60) return null
  if (seconds < 0 || seconds >= 60) return null

  let value = Math.abs(degrees) + minutes / 60 + seconds / 3600
  if (degrees < 0 || /^-/.test(tokens[0])) value = -value
  if (hemisphere) {
    value = NEGATIVE_HEMISPHERES.includes(hemisphere) ? -Math.abs(value) : Math.abs(value)
  }

  return { value, hemisphere, parts: numbers.length }
}

/**
 * Parte un texto con dos coordenadas en sus dos mitades.
 * Contempla separadores explicitos, hemisferios, coma decimal ("-0,18, -78,46") y espacios.
 */
export function splitCoordinatePair (raw: string): [string, string] | null {
  const text = normalizeSymbols(raw)
  if (text === '') return null

  for (const separator of [';', '|', '/']) {
    if (text.includes(separator)) {
      const parts = text.split(separator).map(part => part.trim()).filter(part => part !== '')
      if (parts.length === 2) return [parts[0], parts[1]]
    }
  }

  const upper = text.toUpperCase()
  const hemispheres = upper.match(/[NSEWO]/g) ?? []
  if (hemispheres.length === 2) {
    const firstIndex = upper.indexOf(hemispheres[0])
    const secondIndex = upper.indexOf(hemispheres[1], firstIndex + 1)
    if (/^[NSEWO]/.test(upper)) {
      // Hemisferio delante de cada valor: "S 0 10 50.4 W 78 28 4.2"
      const left = text.slice(0, secondIndex).replace(/[\s,;]+$/, '').trim()
      const right = text.slice(secondIndex).trim()
      if (left !== '' && right !== '') return [left, right]
    } else {
      // Hemisferio detras de cada valor: "0°10'50.4\"S 78°28'04.2\"W"
      const left = text.slice(0, firstIndex + 1).trim()
      const right = text.slice(firstIndex + 1).replace(/^[\s,;]+/, '').trim()
      if (left !== '' && right !== '') return [left, right]
    }
  }

  const commaParts = text.split(',').map(part => part.trim())
  if (commaParts.length === 2 && commaParts.every(part => part !== '')) {
    return [commaParts[0], commaParts[1]]
  }
  // "-0,180653, -78,467834": coma decimal y coma separadora a la vez.
  if (commaParts.length === 4 && commaParts.every(part => /^[+-]?\d+$/.test(part))) {
    return [`${commaParts[0]}.${commaParts[1]}`, `${commaParts[2]}.${commaParts[3]}`]
  }

  const spaceParts = text.split(' ').filter(part => part !== '')
  if (spaceParts.length === 2) return [spaceParts[0], spaceParts[1]]
  if (spaceParts.length === 4) return [spaceParts.slice(0, 2).join(' '), spaceParts.slice(2).join(' ')]
  if (spaceParts.length === 6) return [spaceParts.slice(0, 3).join(' '), spaceParts.slice(3).join(' ')]

  return null
}

/**
 * Interpreta un par latitud/longitud en cualquiera de los formatos admitidos.
 * Si el orden viene invertido (longitud primero) lo corrige e informa con `swapped`.
 */
export function parseCoordinatePair (raw: string, options?: ParseOptions): ParseResult {
  const text = normalizeSymbols(raw ?? '')
  if (text === '') return { ok: false, errorKey: 'errorEmptyInput' }

  const parts = splitCoordinatePair(text)
  if (!parts) return { ok: false, errorKey: 'errorLatLonFormat' }

  const first = parseAngle(parts[0])
  const second = parseAngle(parts[1])
  if (!first || !second) return { ok: false, errorKey: 'errorLatLonFormat' }

  let lat = first.value
  let lon = second.value
  let swapped = false

  const firstIsLongitude = first.hemisphere !== null && LONGITUDE_HEMISPHERES.includes(first.hemisphere)
  const secondIsLatitude = second.hemisphere !== null && LATITUDE_HEMISPHERES.includes(second.hemisphere)
  const firstCannotBeLatitude = Math.abs(first.value) > 90 && Math.abs(second.value) <= 90

  if (firstIsLongitude || secondIsLatitude || firstCannotBeLatitude) {
    lat = second.value
    lon = first.value
    swapped = true
  }

  // Con valores como "-78.46, -0.18" ambos ordenes son numericamente validos; el area de
  // interes es la unica pista disponible para resolverlo.
  if (!swapped && options?.extent && Math.abs(lon) <= 90 &&
      !isInsideExtent(lat, lon, options.extent) && isInsideExtent(lon, lat, options.extent)) {
    const previousLat = lat
    lat = lon
    lon = previousLat
    swapped = true
  }

  return buildResult(lat, lon, 'pair', swapped)
}

function buildResult (lat: number, lon: number, matchedBy: string, swapped = false): ParseResult {
  if (!Number.isFinite(lat) || Math.abs(lat) > 90) return { ok: false, errorKey: 'errorLatitudeRange' }
  if (!Number.isFinite(lon) || Math.abs(lon) > 180) return { ok: false, errorKey: 'errorLongitudeRange' }
  return { ok: true, lat, lon, matchedBy, swapped }
}

/** Patrones de coordenadas presentes en las URL de Google Maps, en orden de preferencia. */
const GOOGLE_PATTERNS: Array<{ regex: RegExp, matchedBy: string }> = [
  // Coordenadas exactas del lugar seleccionado: .../data=...!3d-0.1806!4d-78.4678
  { regex: /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/, matchedBy: 'placeCoordinates' },
  // Parametros explicitos: ?q=, &query=, &ll=, &viewpoint=, &center=, &destination=...
  {
    regex: /[?&](?:q|query|ll|sll|mlat|center|viewpoint|daddr|saddr|destination|origin)=(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/i,
    matchedBy: 'queryParameter'
  },
  // Centro del mapa: /@-0.1806,-78.4678,17z
  { regex: /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/, matchedBy: 'mapCenter' },
  // Ruta /place/-0.1806,-78.4678
  { regex: /\/place\/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/, matchedBy: 'placePath' }
]

/**
 * Interpreta lo que se copia desde Google Maps: el texto de "Copiar coordenadas",
 * una URL completa del navegador, un enlace de "Compartir" o coordenadas en grados/minutos/segundos.
 */
export function parseGoogleMapsInput (raw: string, options?: ParseOptions): ParseResult {
  const text = String(raw ?? '').trim()
  if (text === '') return { ok: false, errorKey: 'errorEmptyInput' }

  // Los enlaces cortos requieren una peticion de red para resolverse; se pide el enlace largo.
  if (/(goo\.gl\/maps|maps\.app\.goo\.gl|g\.co\/kgs)/i.test(text)) {
    return { ok: false, errorKey: 'errorShortLink' }
  }

  const isUrl = /^https?:\/\//i.test(text)
  let decoded = text
  try {
    // El "+" solo significa espacio dentro de una URL; en texto suelto es parte de un Plus Code.
    decoded = decodeURIComponent(isUrl ? text.replace(/\+/g, ' ') : text)
  } catch {
    // Si el texto tiene un % suelto, decodeURIComponent lanza: se usa el texto original.
  }

  for (const { regex, matchedBy } of GOOGLE_PATTERNS) {
    const match = decoded.match(regex)
    if (match) {
      const lat = parseNumber(match[1])
      const lon = parseNumber(match[2])
      if (lat !== null && lon !== null) return buildResult(lat, lon, matchedBy)
    }
  }

  // El parametro de busqueda puede llevar coordenadas en grados/minutos/segundos.
  const queryMatch = decoded.match(/[?&](?:q|query|daddr|destination)=([^&#]+)/i)
  if (queryMatch) {
    const fromQuery = parseCoordinatePair(queryMatch[1], options)
    if (fromQuery.ok) return { ...fromQuery, matchedBy: 'queryText' }
  }

  // Texto pegado directamente ("-0.180653, -78.467834" o "0°10'50.4\"S 78°28'04.2\"W").
  if (!isUrl) {
    const direct = parseCoordinatePair(decoded, options)
    if (direct.ok) return { ...direct, matchedBy: 'plainText' }
  }

  // Plus Code (por ejemplo "V9J6+6R Quito"): no se puede resolver sin llamar a Google.
  // Se busca en el texto original porque al decodificar una URL el "+" se vuelve espacio.
  if (/\b[23456789CFGHJMPQRVWX]{4,6}\+[23456789CFGHJMPQRVWX]{2,3}\b/i.test(text)) {
    return { ok: false, errorKey: 'errorPlusCode' }
  }

  return { ok: false, errorKey: 'errorGoogleFormat' }
}

/** Formatea un valor en grados, minutos y segundos ("0°10'50.35\"S"). */
export function toDms (value: number, isLatitude: boolean, secondsDecimals = 2): string {
  if (!Number.isFinite(value)) return ''
  const hemisphere = isLatitude ? (value < 0 ? 'S' : 'N') : (value < 0 ? 'W' : 'E')
  const absolute = Math.abs(value)

  let degrees = Math.floor(absolute)
  let minutes = Math.floor((absolute - degrees) * 60)
  let seconds = (absolute - degrees - minutes / 60) * 3600

  // El redondeo de los segundos puede desbordar a 60: se reacomoda.
  seconds = Number(seconds.toFixed(secondsDecimals))
  if (seconds >= 60) {
    seconds -= 60
    minutes += 1
  }
  if (minutes >= 60) {
    minutes -= 60
    degrees += 1
  }

  const paddedMinutes = String(minutes).padStart(2, '0')
  const paddedSeconds = seconds.toFixed(secondsDecimals).padStart(secondsDecimals > 0 ? secondsDecimals + 3 : 2, '0')
  return `${degrees}°${paddedMinutes}'${paddedSeconds}"${hemisphere}`
}

/** Formatea un valor en grados y minutos decimales ("0°10.8392'S"). */
export function toDdm (value: number, isLatitude: boolean, minuteDecimals = 4): string {
  if (!Number.isFinite(value)) return ''
  const hemisphere = isLatitude ? (value < 0 ? 'S' : 'N') : (value < 0 ? 'W' : 'E')
  const absolute = Math.abs(value)

  let degrees = Math.floor(absolute)
  let minutes = Number(((absolute - degrees) * 60).toFixed(minuteDecimals))
  if (minutes >= 60) {
    minutes -= 60
    degrees += 1
  }

  return `${degrees}°${minutes.toFixed(minuteDecimals)}'${hemisphere}`
}

/** Formatea un numero con una cantidad fija de decimales, sin notacion cientifica. */
export function formatFixed (value: number, decimals: number): string {
  if (!Number.isFinite(value)) return ''
  return value.toFixed(Math.max(0, Math.min(20, decimals)))
}

/** Indica si un punto en grados decimales cae dentro del rectangulo dado. */
export function isInsideExtent (lat: number, lon: number, extent: Extent | null): boolean {
  if (!extent) return true
  const { xmin, ymin, xmax, ymax } = extent
  if (![xmin, ymin, xmax, ymax].every(Number.isFinite)) return true
  return lon >= Math.min(xmin, xmax) && lon <= Math.max(xmin, xmax) &&
    lat >= Math.min(ymin, ymax) && lat <= Math.max(ymin, ymax)
}
