/** @jsx jsx */
import { React, jsx, css, type AllWidgetProps } from 'jimu-core'
import { JimuMapViewComponent, type JimuMapView } from 'jimu-arcgis'
import { Button, Label, Modal, ModalBody, ModalHeader, Option, Select, TextArea, TextInput } from 'jimu-ui'
import { InputMode, StreetViewMode, type CoordinateSystem, type IMConfig } from '../config'
import defaultMessages from './translations/default'
import {
  formatFixed, isInsideExtent, parseCoordinatePair, parseGoogleMapsInput, parseNumber, toDdm, toDms,
  type Extent, type ParseOptions
} from './utils/coordinate-parser'
import {
  WGS84_WKID, buildMarkerSymbol, buildSpatialReference, loadModules, loadProjectionEngine, projectPoint
} from './utils/arcgis'
import {
  buildGoogleMapsUrl, buildStreetViewEmbedUrl, buildStreetViewPageUrl, buildStreetViewWindowUrl,
  openExternal, openStreetViewWindow
} from './utils/street-view'

interface ProjectedValue {
  id: string
  label: string
  x?: number
  y?: number
  decimals: number
  /** true si este sistema no se pudo calcular (WKID o WKT invalido). */
  failed?: boolean
}

interface LocationResult {
  lat: number
  lon: number
  projected: ProjectedValue[]
  outsideExtent: boolean
  /** true si se detecto el orden invertido (longitud primero) y se corrigio. */
  swapped: boolean
}

type Translate = (id: string, values?: Record<string, unknown>) => string

const DEFAULT_MARKER = { color: '#e60049', size: 12, outlineColor: '#ffffff', outlineWidth: 1.5 }
const DEFAULT_SCALE = 2500

const widgetStyle = css`
  &.widget-ir-a-coordenadas {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: auto;
    padding: 0.75rem;
  }
  .mode-switcher {
    display: flex;
    gap: 0.25rem;
    margin-bottom: 0.75rem;
  }
  .mode-switcher button {
    flex: 1 1 0;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .field-row {
    display: flex;
    gap: 0.5rem;
  }
  .field-row > div {
    flex: 1 1 0;
    min-width: 0;
  }
  .field-label {
    display: block;
    font-size: 0.8125rem;
    margin-bottom: 0.125rem;
  }
  .hint {
    font-size: 0.75rem;
    opacity: 0.75;
    margin: 0.375rem 0 0;
    white-space: pre-line;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 0.75rem;
  }
  .actions button {
    flex: 1 1 auto;
  }
  .message {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    margin-top: 0.75rem;
    padding: 0.5rem 0.625rem;
    border-radius: 2px;
    border-left: 3px solid currentColor;
    font-size: 0.8125rem;
    line-height: 1.35;
  }
  .message p {
    margin: 0;
    flex: 1 1 auto;
  }
  .message button {
    background: none;
    border: 0;
    color: inherit;
    cursor: pointer;
    font-size: 1rem;
    line-height: 1;
    padding: 0;
  }
  .message-error {
    color: var(--sys-color-error-main, #d83020);
    background: var(--sys-color-error-light, rgba(216, 48, 32, 0.12));
  }
  .message-warning {
    color: var(--sys-color-warning-main, #c47b00);
    background: var(--sys-color-warning-light, rgba(196, 123, 0, 0.12));
  }
  .message-info {
    color: var(--sys-color-info-main, #0079c1);
    background: var(--sys-color-info-light, rgba(0, 121, 193, 0.12));
  }
  .result-panel {
    margin-top: 0.75rem;
    padding-top: 0.5rem;
    border-top: 1px solid var(--ref-palette-neutral-500, rgba(128, 128, 128, 0.35));
  }
  .result-panel h4 {
    font-size: 0.75rem;
    letter-spacing: 0.02em;
    margin-bottom: 0.375rem;
    opacity: 0.75;
    text-transform: uppercase;
  }
  .result-row {
    display: flex;
    gap: 0.5rem;
    justify-content: space-between;
    font-size: 0.8125rem;
    padding: 0.125rem 0;
  }
  .result-row .result-label {
    flex: 0 1 auto;
    opacity: 0.8;
  }
  .result-row .result-value {
    flex: 1 1 auto;
    font-family: var(--font-family-monospace, monospace);
    text-align: right;
    word-break: break-word;
  }
  .street-view-frame {
    width: 100%;
    height: 55vh;
    min-height: 320px;
    border: 0;
  }
`

export default function Widget (props: AllWidgetProps<IMConfig>) {
  const { config, useMapWidgetIds, intl } = props

  const translate = React.useCallback<Translate>((id, values) => {
    const defaultMessage = defaultMessages[id] ?? id
    if (!intl) return defaultMessage
    return intl.formatMessage({ id, defaultMessage }, values as any)
  }, [intl])

  const coordinateSystems = React.useMemo<CoordinateSystem[]>(() => {
    const list = config?.coordinateSystems
    return list ? (list.asMutable({ deep: true }) as CoordinateSystem[]) : []
  }, [config?.coordinateSystems])

  const enabledModes = React.useMemo<InputMode[]>(() => {
    const configured = config?.enabledModes ? (config.enabledModes.asMutable() as InputMode[]) : []
    const valid = configured.filter(item => Object.values(InputMode).includes(item))
    // Si en el setting se desactivaron todos los modos, se deja uno utilizable.
    return valid.length > 0 ? valid : [InputMode.LatLon]
  }, [config?.enabledModes])

  const [jimuMapView, setJimuMapView] = React.useState<JimuMapView>(null)
  const [mode, setMode] = React.useState<InputMode>(
    () => (enabledModes.includes(config?.defaultMode) ? config.defaultMode : enabledModes[0])
  )
  const [systemId, setSystemId] = React.useState<string>(
    () => (coordinateSystems.some(item => item.id === config?.defaultCoordinateSystemId)
      ? config.defaultCoordinateSystemId
      : coordinateSystems[0]?.id)
  )
  const [xValue, setXValue] = React.useState('')
  const [yValue, setYValue] = React.useState('')
  const [latValue, setLatValue] = React.useState('')
  const [lonValue, setLonValue] = React.useState('')
  const [googleValue, setGoogleValue] = React.useState('')
  const [result, setResult] = React.useState<LocationResult>(null)
  const [errorKey, setErrorKey] = React.useState<string>(null)
  const [busy, setBusy] = React.useState(false)
  const [streetViewOpen, setStreetViewOpen] = React.useState(false)
  const [popupBlocked, setPopupBlocked] = React.useState(false)

  const streetViewWindowRef = React.useRef<Window | null>(null)
  const graphicsRef = React.useRef<__esri.Graphic[]>([])
  const mapViewRef = React.useRef<JimuMapView>(null)
  mapViewRef.current = jimuMapView

  // El modo activo o el sistema elegido pueden desaparecer al cambiar la configuracion.
  React.useEffect(() => {
    if (!enabledModes.includes(mode)) setMode(enabledModes[0])
  }, [enabledModes, mode])

  React.useEffect(() => {
    if (coordinateSystems.length > 0 && !coordinateSystems.some(item => item.id === systemId)) {
      setSystemId(coordinateSystems[0].id)
    }
  }, [coordinateSystems, systemId])

  const clearGraphics = React.useCallback(() => {
    const view = mapViewRef.current?.view
    if (view && graphicsRef.current.length > 0) {
      graphicsRef.current.forEach(graphic => { view.graphics.remove(graphic) })
    }
    graphicsRef.current = []
  }, [])

  // Al quitar el widget del layout no deben quedar puntos huerfanos en el mapa.
  React.useEffect(() => clearGraphics, [clearGraphics])

  // El motor de proyeccion se apoya en WebAssembly y tarda en cargar: se adelanta su carga
  // para que la primera busqueda no tenga que esperarla.
  React.useEffect(() => {
    void loadProjectionEngine().catch(() => undefined)
  }, [])

  const selectedSystem = React.useMemo(
    () => coordinateSystems.find(item => item.id === systemId) ?? coordinateSystems[0],
    [coordinateSystems, systemId]
  )

  // El area de interes ayuda a resolver pares ambiguos como "-78.46, -0.18",
  // donde ambos valores son latitudes validas.
  const parseOptions = React.useMemo<ParseOptions>(
    () => ({ extent: config?.validation?.extent ? (config.validation.extent.asMutable() as Extent) : null }),
    [config?.validation?.extent]
  )

  const streetViewConfig = config?.streetView
  const streetViewEnabled = streetViewConfig?.enabled !== false
  const streetViewOptions = React.useMemo(
    () => (streetViewConfig ? streetViewConfig.asMutable() : undefined),
    [streetViewConfig]
  )

  /**
   * Muestra Street View en la ubicacion segun el modo configurado.
   *
   * En el modo de ventana independiente se reutiliza siempre la misma ventana: ademas de no
   * llenar el escritorio de ventanas, evita el bloqueo de emergentes en las busquedas siguientes.
   */
  const showStreetView = React.useCallback((lat: number, lon: number) => {
    const mode = streetViewConfig?.mode ?? StreetViewMode.PopupWindow

    if (mode === StreetViewMode.Modal) {
      setStreetViewOpen(true)
      return
    }

    if (mode === StreetViewMode.NewTab) {
      openExternal(buildStreetViewPageUrl(lat, lon, streetViewOptions))
      return
    }

    const opened = openStreetViewWindow(
      buildStreetViewWindowUrl(lat, lon, streetViewOptions),
      { width: streetViewOptions?.windowWidth, height: streetViewOptions?.windowHeight },
      streetViewWindowRef.current
    )
    streetViewWindowRef.current = opened
    setPopupBlocked(!opened)
  }, [streetViewConfig, streetViewOptions])

  /**
   * Punto de entrada unico: recibe siempre grados decimales WGS 84, mueve el mapa,
   * dibuja el punto y calcula la conversion a todos los sistemas configurados.
   */
  const locate = React.useCallback(async (lat: number, lon: number, swapped = false) => {
    const view = mapViewRef.current?.view
    if (!view) {
      setErrorKey('errorNoMap')
      setBusy(false)
      return
    }

    setBusy(true)
    setErrorKey(null)
    try {
      const { Point, Graphic, SpatialReference } = await loadModules()
      const wgs84 = new SpatialReference({ wkid: WGS84_WKID })
      const wgs84Point = new Point({ x: lon, y: lat, spatialReference: wgs84 })

      const projected: ProjectedValue[] = []
      for (const system of coordinateSystems) {
        const decimals = Number.isFinite(system.decimals) ? system.decimals : 2
        try {
          const target = buildSpatialReference(SpatialReference, system)
          const point = await projectPoint(wgs84Point, target, system.transformationWkid)
          projected.push({ id: system.id, label: system.label, x: point.x, y: point.y, decimals })
        } catch (error) {
          // Un sistema mal configurado no debe impedir la navegacion ni ocultar los demas.
          console.error(`[ir-a-coordenadas] No se pudo proyectar a "${system.label}"`, error)
          projected.push({ id: system.id, label: system.label, decimals, failed: true })
        }
      }

      const mapPoint = await projectPoint(wgs84Point, view.spatialReference)

      if (!config?.keepPreviousResults) clearGraphics()

      const popupContent = buildPopupContent(lat, lon, projected, translate)
      const graphic = new Graphic({
        geometry: mapPoint,
        symbol: buildMarkerSymbol(config?.marker ? (config.marker.asMutable() as any) : DEFAULT_MARKER),
        popupTemplate: { title: translate('popupTitle'), content: popupContent } as any
      })
      view.graphics.add(graphic)
      graphicsRef.current = [...graphicsRef.current, graphic]

      const scale = Number(config?.zoomScale)
      // `goTo` se rechaza cuando el usuario interrumpe la animacion: no es un error real.
      await view.goTo({
        target: mapPoint,
        scale: Number.isFinite(scale) && scale > 0 ? scale : DEFAULT_SCALE
      }).catch(() => undefined)

      if (config?.openMapPopup) {
        openPopup(view, mapPoint, translate('popupTitle'), popupContent)
      }

      const extent = config?.validation?.extent
      const outsideExtent = config?.validation?.warnOutsideExtent === true &&
        !isInsideExtent(lat, lon, extent ? extent.asMutable() : null)

      setResult({ lat, lon, projected, outsideExtent, swapped })

      // Se abre solo si asi se configuro o si la ventana ya esta abierta, para que siga
      // al punto nuevo en lugar de quedarse mostrando el anterior.
      const windowAlreadyOpen = streetViewWindowRef.current != null && !streetViewWindowRef.current.closed
      if (streetViewEnabled && (config?.streetView?.autoOpen || windowAlreadyOpen)) {
        showStreetView(lat, lon)
      }
    } catch (error) {
      console.error('[ir-a-coordenadas] No se pudo ubicar la coordenada', error)
      setErrorKey('errorProjection')
      setResult(null)
    } finally {
      setBusy(false)
    }
  }, [clearGraphics, config, coordinateSystems, showStreetView, streetViewEnabled, translate])

  /** Convierte X/Y del sistema elegido a grados decimales y delega en `locate`. */
  const locateFromProjected = React.useCallback(async (x: number, y: number, system: CoordinateSystem) => {
    setBusy(true)
    setErrorKey(null)
    try {
      const { Point, SpatialReference } = await loadModules()
      const point = new Point({ x, y, spatialReference: buildSpatialReference(SpatialReference, system) })
      const geographic = await projectPoint(
        point,
        new SpatialReference({ wkid: WGS84_WKID }),
        system.transformationWkid
      )
      await locate(geographic.y, geographic.x)
    } catch (error) {
      console.error('[ir-a-coordenadas] No se pudo proyectar la coordenada de entrada', error)
      setErrorKey('errorProjection')
      setBusy(false)
    }
  }, [locate])

  const handleGo = React.useCallback(() => {
    if (busy) return

    if (mode === InputMode.Projected) {
      if (!selectedSystem) {
        setErrorKey('errorNoCoordinateSystem')
        return
      }
      if (xValue.trim() === '' || yValue.trim() === '') {
        setErrorKey('errorEmptyInput')
        return
      }
      const x = parseNumber(xValue)
      const y = parseNumber(yValue)
      if (x === null || y === null) {
        setErrorKey('errorXYFormat')
        return
      }
      void locateFromProjected(x, y, selectedSystem)
      return
    }

    if (mode === InputMode.LatLon) {
      const latText = latValue.trim()
      const lonText = lonValue.trim()
      if (latText === '' && lonText === '') {
        setErrorKey('errorEmptyInput')
        return
      }
      // Se combinan ambos campos para reutilizar el mismo lector: asi cada campo admite
      // grados decimales, grados/minutos/segundos y hemisferio indistintamente. Si solo se
      // rellena uno, se acepta que contenga el par completo (caso tipico al pegar).
      const candidates = latText === '' || lonText === ''
        ? [`${latText}${lonText}`]
        : [`${latText}, ${lonText}`, `${latText} ${lonText}`]

      let parsed = parseCoordinatePair(candidates[0], parseOptions)
      for (let i = 1; i < candidates.length && !parsed.ok; i++) {
        parsed = parseCoordinatePair(candidates[i], parseOptions)
      }
      if (!parsed.ok) {
        setErrorKey(parsed.errorKey)
        return
      }
      void locate(parsed.lat, parsed.lon, parsed.swapped)
      return
    }

    if (googleValue.trim() === '') {
      setErrorKey('errorEmptyInput')
      return
    }
    const parsed = parseGoogleMapsInput(googleValue, parseOptions)
    if (!parsed.ok) {
      setErrorKey(parsed.errorKey)
      return
    }
    void locate(parsed.lat, parsed.lon, parsed.swapped)
  }, [
    busy, googleValue, latValue, locate, locateFromProjected, lonValue, mode, parseOptions,
    selectedSystem, xValue, yValue
  ])

  const handleClear = React.useCallback(() => {
    clearGraphics()
    setResult(null)
    setErrorKey(null)
    setPopupBlocked(false)
    setStreetViewOpen(false)
    // El panorama quedaria mostrando un punto que ya no existe en el mapa.
    if (streetViewWindowRef.current && !streetViewWindowRef.current.closed) {
      streetViewWindowRef.current.close()
    }
    streetViewWindowRef.current = null
    setXValue('')
    setYValue('')
    setLatValue('')
    setLonValue('')
    setGoogleValue('')
    const view = mapViewRef.current?.view as any
    if (typeof view?.closePopup === 'function') view.closePopup()
    else if (typeof view?.popup?.close === 'function') view.popup.close()
  }, [clearGraphics])

  const handleStreetView = React.useCallback(() => {
    if (result) showStreetView(result.lat, result.lon)
  }, [result, showStreetView])

  const handleKeyDown = React.useCallback((event: React.KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      handleGo()
    }
  }, [handleGo])

  if (!useMapWidgetIds || useMapWidgetIds.length === 0) {
    return (
      <div className="widget-ir-a-coordenadas jimu-widget" css={widgetStyle}>
        <Message type="warning" text={translate('selectMapHint')} />
      </div>
    )
  }

  return (
    <div className="widget-ir-a-coordenadas jimu-widget" css={widgetStyle}>
      <JimuMapViewComponent
        useMapWidgetId={useMapWidgetIds[0]}
        onActiveViewChange={(view: JimuMapView) => { setJimuMapView(view) }}
      />

      {enabledModes.length > 1 && (
        <div className="mode-switcher" role="tablist">
          {enabledModes.map(item => (
            <Button
              key={item}
              role="tab"
              aria-selected={mode === item}
              type={mode === item ? 'primary' : 'secondary'}
              size="sm"
              title={translate(modeLabelKey(item))}
              onClick={() => { setMode(item); setErrorKey(null) }}
            >
              {translate(modeLabelKey(item))}
            </Button>
          ))}
        </div>
      )}

      {mode === InputMode.Projected && (coordinateSystems.length === 0
        ? <Message type="warning" text={translate('errorNoCoordinateSystem')} />
        : (
          <div className="mode-panel">
            {coordinateSystems.length > 1 && (
              <div className="mb-2">
                <Label className="field-label" for="ir-a-coordenadas-srs">{translate('coordinateSystem')}</Label>
                <Select
                  id="ir-a-coordenadas-srs"
                  size="sm"
                  value={selectedSystem?.id}
                  onChange={evt => { setSystemId(selectValue(evt)) }}
                >
                  {coordinateSystems.map(system => (
                    <Option key={system.id} value={system.id}>{system.label}</Option>
                  ))}
                </Select>
              </div>
            )}
            <div className="field-row">
              <div>
                <Label className="field-label" for="ir-a-coordenadas-x">
                  {selectedSystem?.xLabel || translate('easting')}
                </Label>
                <TextInput
                  id="ir-a-coordenadas-x"
                  size="sm"
                  className="w-100"
                  value={xValue}
                  placeholder="781857.67"
                  onChange={event => { setXValue(event.target.value) }}
                  onKeyDown={handleKeyDown}
                />
              </div>
              <div>
                <Label className="field-label" for="ir-a-coordenadas-y">
                  {selectedSystem?.yLabel || translate('northing')}
                </Label>
                <TextInput
                  id="ir-a-coordenadas-y"
                  size="sm"
                  className="w-100"
                  value={yValue}
                  placeholder="9980012.77"
                  onChange={event => { setYValue(event.target.value) }}
                  onKeyDown={handleKeyDown}
                />
              </div>
            </div>
            <p className="hint">{translate('projectedHint')}</p>
          </div>
          ))}

      {mode === InputMode.LatLon && (
        <div className="mode-panel">
          <div className="field-row">
            <div>
              <Label className="field-label" for="ir-a-coordenadas-lat">{translate('latitude')}</Label>
              <TextInput
                id="ir-a-coordenadas-lat"
                size="sm"
                className="w-100"
                value={latValue}
                placeholder="-0.180653"
                onChange={event => { setLatValue(event.target.value) }}
                onKeyDown={handleKeyDown}
              />
            </div>
            <div>
              <Label className="field-label" for="ir-a-coordenadas-lon">{translate('longitude')}</Label>
              <TextInput
                id="ir-a-coordenadas-lon"
                size="sm"
                className="w-100"
                value={lonValue}
                placeholder="-78.467834"
                onChange={event => { setLonValue(event.target.value) }}
                onKeyDown={handleKeyDown}
              />
            </div>
          </div>
          <p className="hint">{translate('latLonHint')}</p>
        </div>
      )}

      {mode === InputMode.GoogleMaps && (
        <div className="mode-panel">
          <Label className="field-label" for="ir-a-coordenadas-google">{translate('googleMapsText')}</Label>
          <TextArea
            id="ir-a-coordenadas-google"
            className="w-100"
            rows={3}
            value={googleValue}
            placeholder="https://www.google.com/maps/@-0.180653,-78.467834,17z"
            onChange={event => { setGoogleValue(event.target.value) }}
          />
          <p className="hint">{translate('googleMapsHint')}</p>
        </div>
      )}

      <div className="actions">
        <Button type="primary" size="sm" disabled={busy || !jimuMapView} onClick={handleGo}>
          {busy ? translate('locating') : translate('goToLocation')}
        </Button>
        <Button type="tertiary" size="sm" disabled={busy} onClick={handleClear}>
          {translate('clear')}
        </Button>
        {streetViewEnabled && (
          <Button
            type="secondary"
            size="sm"
            title={translate('streetViewTooltip')}
            disabled={!result || busy}
            onClick={handleStreetView}
          >
            {translate('streetView')}
          </Button>
        )}
      </div>

      {errorKey && (
        <Message
          type="error"
          text={translate(errorKey)}
          closeLabel={translate('close')}
          onClose={() => { setErrorKey(null) }}
        />
      )}

      {result?.outsideExtent && (
        <Message
          type="warning"
          text={translate('warningOutsideExtent', { area: config?.validation?.extentLabel || '' })}
        />
      )}

      {result?.swapped && <Message type="info" text={translate('infoSwapped')} />}

      {popupBlocked && result && (
        <React.Fragment>
          <Message
            type="warning"
            text={translate('warningPopupBlocked')}
            closeLabel={translate('close')}
            onClose={() => { setPopupBlocked(false) }}
          />
          <div className="actions">
            <Button
              type="secondary"
              size="sm"
              onClick={() => {
                openExternal(buildStreetViewPageUrl(result.lat, result.lon, streetViewOptions))
                setPopupBlocked(false)
              }}
            >
              {translate('openInGoogleStreetView')}
            </Button>
          </div>
        </React.Fragment>
      )}

      {result && config?.showResultPanel !== false && (
        <div className="result-panel">
          <h4>{translate('resultTitle')}</h4>
          <ResultRow
            label={translate('decimalDegrees')}
            value={`${formatFixed(result.lat, 6)}, ${formatFixed(result.lon, 6)}`}
          />
          <ResultRow
            label={translate('dms')}
            value={`${toDms(result.lat, true)} ${toDms(result.lon, false)}`}
          />
          <ResultRow
            label={translate('ddm')}
            value={`${toDdm(result.lat, true)} ${toDdm(result.lon, false)}`}
          />
          {result.projected.map(item => (
            <ResultRow
              key={item.id}
              label={item.label}
              value={item.failed
                ? translate('errorProjectionSystem')
                : `${formatFixed(item.x, item.decimals)}, ${formatFixed(item.y, item.decimals)}`}
            />
          ))}
          <div className="actions">
            <Button
              type="tertiary"
              size="sm"
              onClick={() => { void copyToClipboard(buildClipboardText(result, translate)) }}
            >
              {translate('copy')}
            </Button>
            <Button
              type="tertiary"
              size="sm"
              onClick={() => { openExternal(buildGoogleMapsUrl(result.lat, result.lon)) }}
            >
              {translate('openInGoogleMaps')}
            </Button>
          </div>
        </div>
      )}

      {streetViewEnabled && result && streetViewConfig?.mode === StreetViewMode.Modal && (
        <Modal isOpen={streetViewOpen} size="lg" centered toggle={() => { setStreetViewOpen(false) }}>
          <ModalHeader toggle={() => { setStreetViewOpen(false) }}>
            {translate('streetViewTitle')}
          </ModalHeader>
          <ModalBody>
            <iframe
              className="street-view-frame"
              title={translate('streetViewTitle')}
              src={buildStreetViewEmbedUrl(result.lat, result.lon, streetViewOptions)}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <div className="actions">
              <Button
                type="tertiary"
                size="sm"
                onClick={() => {
                  openExternal(buildStreetViewPageUrl(result.lat, result.lon, streetViewOptions))
                }}
              >
                {translate('openInGoogleStreetView')}
              </Button>
            </div>
          </ModalBody>
        </Modal>
      )}
    </div>
  )
}

function ResultRow (props: { label: string, value: string }) {
  return (
    <div className="result-row">
      <span className="result-label">{props.label}</span>
      <span className="result-value">{props.value}</span>
    </div>
  )
}

function Message (props: {
  type: 'error' | 'warning' | 'info'
  text: string
  closeLabel?: string
  onClose?: () => void
}) {
  return (
    <div className={`message message-${props.type}`} role="alert">
      <p>{props.text}</p>
      {props.onClose && (
        <button type="button" aria-label={props.closeLabel} onClick={props.onClose}>&#10005;</button>
      )}
    </div>
  )
}

/** Lee el valor seleccionado de un `Select` de jimu-ui (ver nota en el panel de configuracion). */
function selectValue (evt: any): string {
  return evt?.target?.value ?? evt?.currentTarget?.value
}

function modeLabelKey (mode: InputMode): string {
  switch (mode) {
    case InputMode.Projected: return 'modeProjected'
    case InputMode.LatLon: return 'modeLatLon'
    default: return 'modeGoogleMaps'
  }
}

/** Contenido HTML de la ventana emergente del mapa. */
function buildPopupContent (lat: number, lon: number, projected: ProjectedValue[], translate: Translate): string {
  const rows: string[] = [
    row(translate('decimalDegrees'), `${formatFixed(lat, 6)}, ${formatFixed(lon, 6)}`),
    row(translate('dms'), `${toDms(lat, true)} ${toDms(lon, false)}`)
  ]
  projected.forEach(item => {
    if (item.failed) return
    rows.push(row(item.label, `${formatFixed(item.x, item.decimals)}, ${formatFixed(item.y, item.decimals)}`))
  })
  return `<table class="esri-widget__table"><tbody>${rows.join('')}</tbody></table>`
}

function row (label: string, value: string): string {
  return `<tr><th scope="row">${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`
}

/** Las etiquetas provienen de la configuracion, por eso se escapan antes de inyectarlas. */
function escapeHtml (value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function buildClipboardText (result: LocationResult, translate: Translate): string {
  const lines = [
    `${translate('decimalDegrees')}: ${formatFixed(result.lat, 6)}, ${formatFixed(result.lon, 6)}`,
    `${translate('dms')}: ${toDms(result.lat, true)} ${toDms(result.lon, false)}`
  ]
  result.projected.forEach(item => {
    if (item.failed) return
    lines.push(`${item.label}: ${formatFixed(item.x, item.decimals)}, ${formatFixed(item.y, item.decimals)}`)
  })
  return lines.join('\n')
}

async function copyToClipboard (text: string): Promise<void> {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return
    }
  } catch {
    // El portapapeles puede estar bloqueado por permisos: se recurre al metodo antiguo.
  }
  const textArea = document.createElement('textarea')
  textArea.value = text
  textArea.setAttribute('readonly', 'true')
  textArea.style.position = 'fixed'
  textArea.style.opacity = '0'
  document.body.appendChild(textArea)
  textArea.select()
  try {
    document.execCommand('copy')
  } finally {
    document.body.removeChild(textArea)
  }
}

/** `MapView.openPopup` existe desde la version 4.27; antes se usaba `view.popup.open`. */
function openPopup (
  view: __esri.MapView | __esri.SceneView,
  location: __esri.Point,
  title: string,
  content: string
): void {
  const options = { location, title, content }
  const anyView = view as any
  if (typeof anyView.openPopup === 'function') anyView.openPopup(options)
  else if (typeof anyView.popup?.open === 'function') anyView.popup.open(options)
}
