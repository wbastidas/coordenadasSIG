import {
  buildGoogleMapsUrl,
  buildStreetViewEmbedUrl,
  buildStreetViewPageUrl,
  buildStreetViewWindowUrl
} from '../src/runtime/utils/street-view'
import { StreetViewMode, type StreetViewConfig } from '../src/config'

const QUITO = { lat: -0.180653, lon: -78.467834 }

const baseConfig: StreetViewConfig = {
  enabled: true,
  mode: StreetViewMode.PopupWindow,
  autoOpen: false,
  apiKey: '',
  heading: 0,
  pitch: 0,
  fov: 90,
  windowWidth: 900,
  windowHeight: 600
}

describe('buildStreetViewPageUrl', () => {
  it('usa el punto final oficial de panorama', () => {
    const url = new URL(buildStreetViewPageUrl(QUITO.lat, QUITO.lon, baseConfig))
    expect(url.origin + url.pathname).toBe('https://www.google.com/maps/@')
    expect(url.searchParams.get('map_action')).toBe('pano')
    expect(url.searchParams.get('viewpoint')).toBe('-0.1806530,-78.4678340')
  })

  it('limita los angulos fuera de rango', () => {
    const url = new URL(buildStreetViewPageUrl(QUITO.lat, QUITO.lon, { ...baseConfig, pitch: 200, fov: 500 }))
    expect(url.searchParams.get('pitch')).toBe('90')
    expect(url.searchParams.get('fov')).toBe('100')
  })

  it('funciona sin configuracion', () => {
    const url = new URL(buildStreetViewPageUrl(QUITO.lat, QUITO.lon))
    expect(url.searchParams.get('heading')).toBe('0')
  })
})

describe('buildStreetViewEmbedUrl', () => {
  it('usa la Embed API cuando hay clave', () => {
    const url = new URL(buildStreetViewEmbedUrl(QUITO.lat, QUITO.lon, { ...baseConfig, apiKey: 'CLAVE' }))
    expect(url.origin + url.pathname).toBe('https://www.google.com/maps/embed/v1/streetview')
    expect(url.searchParams.get('key')).toBe('CLAVE')
    expect(url.searchParams.get('location')).toBe('-0.1806530,-78.4678340')
  })

  it('recurre al visor publico cuando no hay clave', () => {
    const url = new URL(buildStreetViewEmbedUrl(QUITO.lat, QUITO.lon, baseConfig))
    expect(url.searchParams.get('output')).toBe('svembed')
    expect(url.searchParams.get('cbll')).toBe('-0.1806530,-78.4678340')
  })

  it('ignora una clave con solo espacios', () => {
    const url = new URL(buildStreetViewEmbedUrl(QUITO.lat, QUITO.lon, { ...baseConfig, apiKey: '   ' }))
    expect(url.searchParams.get('output')).toBe('svembed')
  })
})

describe('buildStreetViewWindowUrl', () => {
  it('sin clave abre Google Maps en modo panorama, que es una pagina de primer nivel valida', () => {
    const url = new URL(buildStreetViewWindowUrl(QUITO.lat, QUITO.lon, baseConfig))
    expect(url.searchParams.get('map_action')).toBe('pano')
  })

  it('con clave usa el visor incrustado, que ocupa toda la ventana', () => {
    const url = new URL(buildStreetViewWindowUrl(QUITO.lat, QUITO.lon, { ...baseConfig, apiKey: 'CLAVE' }))
    expect(url.pathname).toBe('/maps/embed/v1/streetview')
  })
})

describe('buildGoogleMapsUrl', () => {
  it('centra Google Maps en el punto', () => {
    const url = new URL(buildGoogleMapsUrl(QUITO.lat, QUITO.lon))
    expect(url.origin + url.pathname).toBe('https://www.google.com/maps/search/')
    expect(url.searchParams.get('query')).toBe('-0.1806530,-78.4678340')
  })
})
