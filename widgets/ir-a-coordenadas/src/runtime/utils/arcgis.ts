import { loadArcGISJSAPIModules } from 'jimu-arcgis'
import type { CoordinateSystem } from '../../config'

export const WGS84_WKID = 4326

/** Tiempo maximo de espera al tantear una API de proyeccion antes de probar la otra. */
const ENGINE_PROBE_TIMEOUT = 12000

export interface ArcGISModules {
  Point: typeof __esri.Point
  Graphic: typeof __esri.Graphic
  SpatialReference: typeof __esri.SpatialReference
}

/**
 * Fachada sobre las dos APIs de proyeccion del SDK, para que el resto del widget no dependa
 * de cual esta disponible.
 *
 * - SDK 4.32 y posteriores (incluido 5.x): `esri/geometry/operators/projectOperator`.
 * - SDK anteriores a 4.32: `esri/geometry/projection`, eliminado en la version 5.
 */
export interface ProjectionEngine {
  /** Identificador de la API en uso; util para depurar. */
  readonly kind: 'operator' | 'legacy'
  project: (
    point: __esri.Point,
    outSpatialReference: __esri.SpatialReference,
    transformation?: any
  ) => __esri.Point
  /** Transformacion geografica predeterminada entre dos sistemas, o null si no hace falta. */
  getDefaultTransformation: (
    inSpatialReference: __esri.SpatialReference,
    outSpatialReference: __esri.SpatialReference
  ) => any
  /** Construye una transformacion a partir del WKID indicado en la configuracion. */
  createTransformation: (wkid: number) => any
}

let modulesPromise: Promise<ArcGISModules> | null = null
let enginePromise: Promise<ProjectionEngine> | null = null

/** Carga bajo demanda (y una sola vez) los modulos del SDK que no cambiaron entre versiones. */
export async function loadModules (): Promise<ArcGISModules> {
  if (!modulesPromise) {
    modulesPromise = loadArcGISJSAPIModules([
      'esri/geometry/Point',
      'esri/Graphic',
      'esri/geometry/SpatialReference'
    ]).then(([Point, Graphic, SpatialReference]) => ({ Point, Graphic, SpatialReference }))
      .catch(error => {
        modulesPromise = null // permite reintentar si fallo la descarga
        throw error
      })
  }
  return modulesPromise
}

/**
 * Un modulo inexistente hace que el cargador de dojo emita un error de script. Normalmente eso
 * rechaza la promesa, pero no esta garantizado, asi que se acota la espera para poder pasar a la
 * otra API en lugar de quedar colgado.
 */
async function withTimeout<T> (promise: Promise<T>, milliseconds: number): Promise<T> {
  let timer: any
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => { reject(new Error('timeout')) }, milliseconds)
      })
    ])
  } finally {
    clearTimeout(timer)
  }
}

/** API de operadores, presente desde la version 4.32 del SDK y unica disponible en la 5.x. */
async function loadOperatorEngine (): Promise<ProjectionEngine> {
  const [projectOperator, transformationUtils, GeographicTransformation, GeographicTransformationStep] =
    await loadArcGISJSAPIModules([
      'esri/geometry/operators/projectOperator',
      'esri/geometry/operators/support/geographicTransformationUtils',
      'esri/geometry/operators/support/GeographicTransformation',
      'esri/geometry/operators/support/GeographicTransformationStep'
    ])

  // Los operadores se apoyan en WebAssembly: hay que cargarlos antes de usarlos.
  if (!projectOperator.isLoaded()) await projectOperator.load()
  if (!transformationUtils.isLoaded()) await transformationUtils.load()

  return {
    kind: 'operator',
    project: (point, outSpatialReference, transformation) => {
      const options = transformation ? { geographicTransformation: transformation } : undefined
      return projectOperator.execute(point, outSpatialReference, options) as __esri.Point
    },
    getDefaultTransformation: (inSpatialReference, outSpatialReference) =>
      transformationUtils.getTransformation(inSpatialReference, outSpatialReference),
    createTransformation: (wkid: number) =>
      new GeographicTransformation({ steps: [new GeographicTransformationStep({ wkid })] })
  }
}

/** API anterior a 4.32, que la version 5 del SDK ya no incluye. */
async function loadLegacyEngine (): Promise<ProjectionEngine> {
  const [projection, GeographicTransformation, GeographicTransformationStep] =
    await loadArcGISJSAPIModules([
      'esri/geometry/projection',
      'esri/geometry/support/GeographicTransformation',
      'esri/geometry/support/GeographicTransformationStep'
    ])

  if (typeof projection.load === 'function') await projection.load()

  return {
    kind: 'legacy',
    project: (point, outSpatialReference, transformation) => {
      const projected = projection.project(point, outSpatialReference, transformation)
      return (Array.isArray(projected) ? projected[0] : projected) as __esri.Point
    },
    getDefaultTransformation: (inSpatialReference, outSpatialReference) => (
      typeof projection.getTransformation === 'function'
        ? projection.getTransformation(inSpatialReference, outSpatialReference)
        : null
    ),
    createTransformation: (wkid: number) =>
      new GeographicTransformation({ steps: [new GeographicTransformationStep({ wkid })] })
  }
}

/**
 * Devuelve el motor de proyeccion disponible en esta version del SDK.
 *
 * Se intenta primero la API de operadores porque es la unica que existe en la version 5, y se
 * recurre a la anterior solo si no esta, es decir en instalaciones con un SDK previo al 4.32.
 */
export async function loadProjectionEngine (): Promise<ProjectionEngine> {
  if (!enginePromise) {
    enginePromise = withTimeout(loadOperatorEngine(), ENGINE_PROBE_TIMEOUT)
      .catch(async operatorError => {
        console.warn(
          '[ir-a-coordenadas] No se pudo usar esri/geometry/operators/projectOperator; ' +
          'se intenta con esri/geometry/projection (SDK anterior a 4.32).',
          operatorError
        )
        return await loadLegacyEngine()
      })
      .catch(error => {
        enginePromise = null // permite reintentar en la siguiente busqueda
        throw error
      })
  }
  return enginePromise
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
  if (isSameSpatialReference(point.spatialReference, outSpatialReference)) {
    return point
  }

  const engine = await loadProjectionEngine()
  const transformation = transformationWkid != null && Number.isFinite(transformationWkid) && transformationWkid > 0
    ? engine.createTransformation(transformationWkid)
    : engine.getDefaultTransformation(point.spatialReference, outSpatialReference)

  const result = engine.project(point, outSpatialReference, transformation)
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
