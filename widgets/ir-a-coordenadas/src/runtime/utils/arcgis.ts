import { loadArcGISJSAPIModules } from 'jimu-arcgis'
import type { CoordinateSystem } from '../../config'

export const WGS84_WKID = 4326

export interface ArcGISModules {
  Point: typeof __esri.Point
  Graphic: typeof __esri.Graphic
  SpatialReference: typeof __esri.SpatialReference
  projection: __esri.projection
}

let modulesPromise: Promise<ArcGISModules> | null = null

/**
 * Carga bajo demanda (y una sola vez) los modulos del SDK de ArcGIS que necesita el widget.
 * El motor de proyeccion se inicializa aqui para que `projectPoint` sea sincrono despues.
 */
export async function loadModules (): Promise<ArcGISModules> {
  if (!modulesPromise) {
    modulesPromise = loadArcGISJSAPIModules([
      'esri/geometry/Point',
      'esri/Graphic',
      'esri/geometry/SpatialReference',
      'esri/geometry/projection'
    ]).then(async ([Point, Graphic, SpatialReference, projection]) => {
      // En versiones recientes del SDK el motor ya viene cargado, pero `load()` sigue siendo seguro.
      if (typeof projection.load === 'function') {
        await projection.load()
      }
      return { Point, Graphic, SpatialReference, projection }
    }).catch(error => {
      modulesPromise = null // permite reintentar si fallo la descarga
      throw error
    })
  }
  return modulesPromise
}

/** Construye una SpatialReference a partir de la configuracion del sistema (WKT tiene prioridad). */
export function buildSpatialReference (
  SpatialReference: typeof __esri.SpatialReference,
  system: CoordinateSystem
): __esri.SpatialReference {
  if (!system) return new SpatialReference({ wkid: WGS84_WKID })
  const wkt = typeof system.wkt === 'string' ? system.wkt.trim() : ''
  if (wkt !== '') return new SpatialReference({ wkt } as any)
  return new SpatialReference({ wkid: system.wkid })
}

/** Dos sistemas son equivalentes si comparten WKID (o WKT) — evita proyectar innecesariamente. */
function isSameSpatialReference (a: __esri.SpatialReference, b: __esri.SpatialReference): boolean {
  if (!a || !b) return false
  if (typeof (a as any).equals === 'function') return (a as any).equals(b)
  if (a.wkid && b.wkid) return a.wkid === b.wkid || a.wkid === b.latestWkid || a.latestWkid === b.wkid
  return a.wkt != null && a.wkt === b.wkt
}

/**
 * Proyecta un punto al sistema indicado.
 *
 * `transformationWkid` permite forzar una transformacion geografica concreta (por ejemplo
 * al pasar de PSAD56 a WGS 84); si se omite, se usa la que el motor considera predeterminada.
 */
export async function projectPoint (
  point: __esri.Point,
  outSpatialReference: __esri.SpatialReference,
  transformationWkid?: number
): Promise<__esri.Point> {
  const { projection } = await loadModules()

  if (isSameSpatialReference(point.spatialReference, outSpatialReference)) {
    return point
  }

  let transformation: __esri.GeographicTransformation = null
  if (transformationWkid != null && Number.isFinite(transformationWkid) && transformationWkid > 0) {
    const [GeographicTransformation, GeographicTransformationStep] = await loadArcGISJSAPIModules([
      'esri/geometry/support/GeographicTransformation',
      'esri/geometry/support/GeographicTransformationStep'
    ])
    transformation = new GeographicTransformation({
      steps: [new GeographicTransformationStep({ wkid: transformationWkid })]
    })
  } else if (typeof projection.getTransformation === 'function') {
    transformation = projection.getTransformation(point.spatialReference, outSpatialReference)
  }

  const projected = projection.project(point, outSpatialReference, transformation)
  const result = (Array.isArray(projected) ? projected[0] : projected) as __esri.Point
  if (!result || !Number.isFinite(result.x) || !Number.isFinite(result.y)) {
    throw new Error('projection-failed')
  }
  return result
}

/** Simbolo del punto localizado. El autocast del SDK convierte el objeto plano en un simbolo real. */
export function buildMarkerSymbol (marker: {
  color: string
  size: number
  outlineColor: string
  outlineWidth: number
}): any {
  return {
    type: 'simple-marker',
    style: 'circle',
    color: marker?.color ?? '#e60049',
    size: marker?.size ?? 12,
    outline: {
      color: marker?.outlineColor ?? '#ffffff',
      width: marker?.outlineWidth ?? 1.5
    }
  }
}
