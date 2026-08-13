import {
  formatFixed,
  isInsideExtent,
  parseAngle,
  parseCoordinatePair,
  parseGoogleMapsInput,
  parseNumber,
  splitCoordinatePair,
  toDdm,
  toDms
} from '../src/runtime/utils/coordinate-parser'

/** Quito, plaza de la Independencia (aprox.), usado como caso de referencia. */
const QUITO = { lat: -0.180653, lon: -78.467834 }
/** Rectangulo aproximado de Ecuador continental e insular. */
const ECUADOR = { xmin: -92.5, ymin: -5.2, xmax: -75.0, ymax: 2.0 }

describe('parseNumber', () => {
  it('lee numeros con punto decimal', () => {
    expect(parseNumber('778120.45')).toBeCloseTo(778120.45, 5)
    expect(parseNumber('-0.180653')).toBeCloseTo(-0.180653, 6)
  })

  it('lee numeros con coma decimal', () => {
    expect(parseNumber('778120,45')).toBeCloseTo(778120.45, 5)
    expect(parseNumber('-0,180653')).toBeCloseTo(-0.180653, 6)
  })

  it('descarta los separadores de miles', () => {
    expect(parseNumber('9.980.025,10')).toBeCloseTo(9980025.1, 3)
    expect(parseNumber('9,980,025.10')).toBeCloseTo(9980025.1, 3)
    expect(parseNumber('9.980.025')).toBeCloseTo(9980025, 3)
  })

  it('rechaza texto que no es numerico', () => {
    expect(parseNumber('')).toBeNull()
    expect(parseNumber('abc')).toBeNull()
    expect(parseNumber('12a')).toBeNull()
  })
})

describe('parseAngle', () => {
  it('lee grados decimales', () => {
    expect(parseAngle('-0.180653').value).toBeCloseTo(-0.180653, 6)
  })

  it('lee grados, minutos y segundos con hemisferio al final', () => {
    expect(parseAngle('0°10\'50.4"S').value).toBeCloseTo(-0.1806667, 6)
    expect(parseAngle('78°28\'04.2"W').value).toBeCloseTo(-78.4678333, 6)
  })

  it('acepta la O de Oeste', () => {
    expect(parseAngle('78°28\'04.2"O').value).toBeCloseTo(-78.4678333, 6)
  })

  it('lee grados y minutos decimales', () => {
    expect(parseAngle('0°10.84\'S').value).toBeCloseTo(-0.1806667, 4)
  })

  it('acepta el hemisferio al inicio', () => {
    expect(parseAngle('W 78 28 4.2').value).toBeCloseTo(-78.4678333, 6)
  })

  it('conserva el signo negativo cuando los grados son cero', () => {
    expect(parseAngle('-0 10 50.4').value).toBeCloseTo(-0.1806667, 6)
  })

  it('rechaza minutos o segundos fuera de rango', () => {
    expect(parseAngle('10 75 00')).toBeNull()
    expect(parseAngle('10 30 90')).toBeNull()
  })

  it('rechaza texto sin numeros', () => {
    expect(parseAngle('Quito')).toBeNull()
    expect(parseAngle('')).toBeNull()
  })
})

describe('splitCoordinatePair', () => {
  it('separa por coma', () => {
    expect(splitCoordinatePair('-0.180653, -78.467834')).toEqual(['-0.180653', '-78.467834'])
  })

  it('separa cuando la coma tambien es separador decimal', () => {
    expect(splitCoordinatePair('-0,180653, -78,467834')).toEqual(['-0.180653', '-78.467834'])
  })

  it('separa por hemisferio final', () => {
    expect(splitCoordinatePair('0°10\'50.4"S 78°28\'04.2"W'))
      .toEqual(['0°10\'50.4"S', '78°28\'04.2"W'])
  })

  it('separa por hemisferio inicial', () => {
    expect(splitCoordinatePair('S 0 10 50.4 W 78 28 4.2'))
      .toEqual(['S 0 10 50.4', 'W 78 28 4.2'])
  })

  it('separa por punto y coma', () => {
    expect(splitCoordinatePair('-0,180653; -78,467834')).toEqual(['-0,180653', '-78,467834'])
  })
})

describe('parseCoordinatePair', () => {
  it('lee un par en grados decimales', () => {
    const result = parseCoordinatePair('-0.180653, -78.467834')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.lat).toBeCloseTo(QUITO.lat, 6)
      expect(result.lon).toBeCloseTo(QUITO.lon, 6)
      expect(result.swapped).toBe(false)
    }
  })

  it('lee un par en grados, minutos y segundos', () => {
    const result = parseCoordinatePair('0°10\'50.4"S 78°28\'04.2"W')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.lat).toBeCloseTo(-0.18067, 4)
      expect(result.lon).toBeCloseTo(-78.46783, 4)
    }
  })

  it('corrige el orden cuando el primer valor no puede ser una latitud', () => {
    const result = parseCoordinatePair('120, 45')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.lat).toBeCloseTo(45, 6)
      expect(result.lon).toBeCloseTo(120, 6)
      expect(result.swapped).toBe(true)
    }
  })

  it('corrige el orden usando el area de interes cuando ambos valores son validos', () => {
    const result = parseCoordinatePair('-78.467834, -0.180653', { extent: ECUADOR })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.lat).toBeCloseTo(QUITO.lat, 6)
      expect(result.lon).toBeCloseTo(QUITO.lon, 6)
      expect(result.swapped).toBe(true)
    }
  })

  it('no altera el orden correcto aunque se indique el area de interes', () => {
    const result = parseCoordinatePair('-0.180653, -78.467834', { extent: ECUADOR })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.lat).toBeCloseTo(QUITO.lat, 6)
      expect(result.swapped).toBe(false)
    }
  })

  it('sin area de interes conserva el orden tal como se escribio', () => {
    const result = parseCoordinatePair('-78.467834, -0.180653')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.lat).toBeCloseTo(-78.467834, 6)
      expect(result.swapped).toBe(false)
    }
  })

  it('corrige el orden guiandose por los hemisferios', () => {
    const result = parseCoordinatePair('78°28\'04.2"W 0°10\'50.4"S')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.lat).toBeCloseTo(-0.18067, 4)
      expect(result.lon).toBeCloseTo(-78.46783, 4)
      expect(result.swapped).toBe(true)
    }
  })

  it('rechaza latitudes imposibles', () => {
    const result = parseCoordinatePair('120, 200')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errorKey).toBe('errorLatitudeRange')
  })

  it('rechaza texto vacio o sin coordenadas', () => {
    expect(parseCoordinatePair('')).toEqual({ ok: false, errorKey: 'errorEmptyInput' })
    expect(parseCoordinatePair('Quito, Ecuador').ok).toBe(false)
  })
})

describe('parseGoogleMapsInput', () => {
  it('lee el texto de "Copiar coordenadas"', () => {
    const result = parseGoogleMapsInput('-0.180653, -78.467834')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.lat).toBeCloseTo(QUITO.lat, 6)
      expect(result.matchedBy).toBe('plainText')
    }
  })

  it('lee la URL del navegador con el centro del mapa', () => {
    const result = parseGoogleMapsInput('https://www.google.com/maps/@-0.180653,-78.467834,17z')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.lat).toBeCloseTo(QUITO.lat, 6)
      expect(result.lon).toBeCloseTo(QUITO.lon, 6)
      expect(result.matchedBy).toBe('mapCenter')
    }
  })

  it('prefiere las coordenadas exactas del lugar (!3d!4d) sobre el centro del mapa', () => {
    const url = 'https://www.google.com/maps/place/Quito/@-0.2,-78.5,12z/data=!3m1!4b1!4m5!3m4!1s0x0:0x0!8m2!3d-0.180653!4d-78.467834'
    const result = parseGoogleMapsInput(url)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.lat).toBeCloseTo(QUITO.lat, 6)
      expect(result.lon).toBeCloseTo(QUITO.lon, 6)
      expect(result.matchedBy).toBe('placeCoordinates')
    }
  })

  it('lee el parametro de consulta', () => {
    const result = parseGoogleMapsInput('https://maps.google.com/?q=-0.180653,-78.467834')
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.lon).toBeCloseTo(QUITO.lon, 6)
  })

  it('lee coordenadas en grados/minutos/segundos codificadas en la URL', () => {
    const url = 'https://www.google.com/maps/search/?api=1&query=0%C2%B010%2750.4%22S+78%C2%B028%2704.2%22W'
    const result = parseGoogleMapsInput(url)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.lat).toBeCloseTo(-0.18067, 4)
      expect(result.lon).toBeCloseTo(-78.46783, 4)
    }
  })

  it('avisa cuando el enlace es corto', () => {
    const result = parseGoogleMapsInput('https://maps.app.goo.gl/abcdefg')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errorKey).toBe('errorShortLink')
  })

  it('avisa cuando se pega un Plus Code', () => {
    const result = parseGoogleMapsInput('V9J6+6R Quito')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errorKey).toBe('errorPlusCode')
  })

  it('rechaza texto sin coordenadas', () => {
    const result = parseGoogleMapsInput('https://www.google.com/maps/place/Quito')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errorKey).toBe('errorGoogleFormat')
  })
})

describe('formateo', () => {
  it('convierte a grados, minutos y segundos', () => {
    expect(toDms(QUITO.lat, true)).toBe('0°10\'50.35"S')
    expect(toDms(QUITO.lon, false)).toBe('78°28\'04.20"W')
  })

  it('reacomoda el desborde de los segundos al redondear', () => {
    expect(toDms(0.9999999, true)).toBe('1°00\'00.00"N')
  })

  it('convierte a grados y minutos decimales', () => {
    expect(toDdm(QUITO.lat, true)).toBe('0°10.8392\'S')
  })

  it('formatea con decimales fijos', () => {
    expect(formatFixed(778120.4567, 2)).toBe('778120.46')
    expect(formatFixed(Number.NaN, 2)).toBe('')
  })
})

describe('isInsideExtent', () => {
  const ecuador = { xmin: -92.5, ymin: -5.2, xmax: -75.0, ymax: 2.0 }

  it('acepta un punto dentro del area', () => {
    expect(isInsideExtent(QUITO.lat, QUITO.lon, ecuador)).toBe(true)
  })

  it('rechaza un punto fuera del area', () => {
    expect(isInsideExtent(40.4168, -3.7038, ecuador)).toBe(false)
  })

  it('no valida cuando no hay rectangulo configurado', () => {
    expect(isInsideExtent(40.4168, -3.7038, null)).toBe(true)
  })
})
