/** @jsx jsx */
import { React, jsx, css, type IntlShape } from 'jimu-core'
import type { AllWidgetSettingProps } from 'jimu-for-builder'
import { MapWidgetSelector, SettingRow, SettingSection } from 'jimu-ui/advanced/setting-components'
import { Button, Label, NumericInput, Option, Select, Switch, TextArea, TextInput } from 'jimu-ui'
import { ColorPicker } from 'jimu-ui/basic/color-picker'
import { InputMode, StreetViewMode, type Config, type CoordinateSystem, type IMConfig } from '../config'
import defaultMessages from './translations/default'
import { COORDINATE_SYSTEM_PRESETS } from './presets'

const settingStyle = css`
  .system-card {
    border: 1px solid var(--ref-palette-neutral-500, rgba(128, 128, 128, 0.35));
    border-radius: 2px;
    margin-bottom: 0.5rem;
    padding: 0.5rem;
  }
  .system-card .system-card-header {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    margin-bottom: 0.25rem;
  }
  .system-card .system-card-header .title {
    flex: 1 1 auto;
    font-size: 0.8125rem;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .inline-fields {
    display: flex;
    gap: 0.5rem;
  }
  .inline-fields > div {
    flex: 1 1 0;
    min-width: 0;
  }
  .sub-label {
    display: block;
    font-size: 0.75rem;
    opacity: 0.8;
    margin-bottom: 0.125rem;
  }
  .hint {
    font-size: 0.75rem;
    opacity: 0.75;
    margin: 0.25rem 0 0;
  }
`

export default function Setting (props: AllWidgetSettingProps<IMConfig>) {
  const { config, intl } = props

  const translate = React.useCallback((id: string) => {
    const defaultMessage = defaultMessages[id] ?? id
    if (!intl) return defaultMessage
    return (intl as IntlShape).formatMessage({ id, defaultMessage })
  }, [intl])

  const updateConfig = React.useCallback((next: IMConfig) => {
    props.onSettingChange({ id: props.id, config: next })
  }, [props])

  const setValue = React.useCallback(<K extends keyof Config>(key: K, value: Config[K]) => {
    updateConfig(config.set(key as string, value))
  }, [config, updateConfig])

  const setNested = React.useCallback((path: string[], value: unknown) => {
    updateConfig(config.setIn(path, value) as IMConfig)
  }, [config, updateConfig])

  const systems = React.useMemo<CoordinateSystem[]>(
    () => (config?.coordinateSystems ? (config.coordinateSystems.asMutable({ deep: true }) as CoordinateSystem[]) : []),
    [config?.coordinateSystems]
  )

  const enabledModes = React.useMemo<InputMode[]>(
    () => (config?.enabledModes ? (config.enabledModes.asMutable() as InputMode[]) : []),
    [config?.enabledModes]
  )

  const updateSystems = React.useCallback((next: CoordinateSystem[]) => {
    const patch: Partial<Config> = { coordinateSystems: next }
    // El sistema predeterminado debe seguir existiendo tras editar la lista.
    if (!next.some(system => system.id === config?.defaultCoordinateSystemId)) {
      patch.defaultCoordinateSystemId = next[0]?.id ?? ''
    }
    updateConfig(config.merge(patch) as IMConfig)
  }, [config, updateConfig])

  const updateSystem = React.useCallback((index: number, changes: Partial<CoordinateSystem>) => {
    updateSystems(systems.map((system, i) => (i === index ? { ...system, ...changes } : system)))
  }, [systems, updateSystems])

  const moveSystem = React.useCallback((index: number, offset: number) => {
    const target = index + offset
    if (target < 0 || target >= systems.length) return
    const next = [...systems]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    updateSystems(next)
  }, [systems, updateSystems])

  const addPreset = React.useCallback((presetId: string) => {
    const preset = COORDINATE_SYSTEM_PRESETS.find(item => item.id === presetId)
    if (!preset) return
    updateSystems([...systems, { ...preset, id: uniqueId(preset.id, systems) }])
  }, [systems, updateSystems])

  const toggleMode = React.useCallback((mode: InputMode, enabled: boolean) => {
    const next = enabled
      ? [...enabledModes.filter(item => item !== mode), mode]
      : enabledModes.filter(item => item !== mode)
    // Se ordena siempre igual para que el runtime no dependa del orden de los clics.
    const ordered = Object.values(InputMode).filter(item => next.includes(item))
    const patch: Partial<Config> = { enabledModes: ordered }
    if (!ordered.includes(config?.defaultMode)) {
      patch.defaultMode = ordered[0]
    }
    updateConfig(config.merge(patch) as IMConfig)
  }, [config, enabledModes, updateConfig])

  const streetView = config?.streetView

  return (
    <div className="widget-setting-ir-a-coordenadas" css={settingStyle}>
      <SettingSection title={translate('sectionMap')}>
        <SettingRow>
          <MapWidgetSelector
            onSelect={(useMapWidgetIds: string[]) => {
              props.onSettingChange({ id: props.id, useMapWidgetIds })
            }}
            useMapWidgetIds={props.useMapWidgetIds}
          />
        </SettingRow>
      </SettingSection>

      <SettingSection title={translate('sectionModes')}>
        {Object.values(InputMode).map(mode => (
          <SettingRow key={mode} label={translate(`mode_${mode}`)}>
            <Switch
              checked={enabledModes.includes(mode)}
              onChange={(event, checked) => { toggleMode(mode, checked ?? event.target.checked) }}
            />
          </SettingRow>
        ))}
        <SettingRow label={translate('defaultMode')} flow="wrap">
          <Select
            size="sm"
            value={config?.defaultMode}
            onChange={(event, value) => { setValue('defaultMode', (value ?? event?.target?.value) as InputMode) }}
          >
            {enabledModes.map(mode => (
              <Option key={mode} value={mode}>{translate(`mode_${mode}`)}</Option>
            ))}
          </Select>
        </SettingRow>
      </SettingSection>

      <SettingSection title={translate('sectionCoordinateSystems')}>
        <p className="hint">{translate('coordinateSystemsHint')}</p>
        {systems.map((system, index) => (
          <div className="system-card" key={`${system.id}-${index}`}>
            <div className="system-card-header">
              <span className="title" title={system.label}>{system.label || system.id}</span>
              <Button
                size="sm"
                type="tertiary"
                icon
                title={translate('moveUp')}
                disabled={index === 0}
                onClick={() => { moveSystem(index, -1) }}
              >
                &#8593;
              </Button>
              <Button
                size="sm"
                type="tertiary"
                icon
                title={translate('moveDown')}
                disabled={index === systems.length - 1}
                onClick={() => { moveSystem(index, 1) }}
              >
                &#8595;
              </Button>
              <Button
                size="sm"
                type="tertiary"
                icon
                title={translate('remove')}
                onClick={() => { updateSystems(systems.filter((_, i) => i !== index)) }}
              >
                &#10005;
              </Button>
            </div>

            <Label className="sub-label">{translate('systemLabel')}</Label>
            <TextInput
              size="sm"
              className="w-100"
              value={system.label ?? ''}
              onChange={event => { updateSystem(index, { label: event.target.value }) }}
            />

            <div className="inline-fields mt-1">
              <div>
                <Label className="sub-label">{translate('systemWkid')}</Label>
                <TextInput
                  size="sm"
                  className="w-100"
                  value={system.wkid != null ? String(system.wkid) : ''}
                  placeholder="32717"
                  onChange={event => {
                    const parsed = parseInt(event.target.value, 10)
                    updateSystem(index, { wkid: Number.isFinite(parsed) ? parsed : undefined })
                  }}
                />
              </div>
              <div>
                <Label className="sub-label">{translate('systemDecimals')}</Label>
                <NumericInput
                  size="sm"
                  className="w-100"
                  min={0}
                  max={10}
                  step={1}
                  value={system.decimals ?? 2}
                  onChange={value => { updateSystem(index, { decimals: value }) }}
                />
              </div>
            </div>

            <div className="inline-fields mt-1">
              <div>
                <Label className="sub-label">{translate('systemXLabel')}</Label>
                <TextInput
                  size="sm"
                  className="w-100"
                  value={system.xLabel ?? ''}
                  onChange={event => { updateSystem(index, { xLabel: event.target.value }) }}
                />
              </div>
              <div>
                <Label className="sub-label">{translate('systemYLabel')}</Label>
                <TextInput
                  size="sm"
                  className="w-100"
                  value={system.yLabel ?? ''}
                  onChange={event => { updateSystem(index, { yLabel: event.target.value }) }}
                />
              </div>
            </div>

            <Label className="sub-label mt-1">{translate('systemTransformation')}</Label>
            <TextInput
              size="sm"
              className="w-100"
              value={system.transformationWkid != null ? String(system.transformationWkid) : ''}
              placeholder={translate('systemTransformationPlaceholder')}
              onChange={event => {
                const parsed = parseInt(event.target.value, 10)
                updateSystem(index, { transformationWkid: Number.isFinite(parsed) ? parsed : undefined })
              }}
            />

            <Label className="sub-label mt-1">{translate('systemWkt')}</Label>
            <TextArea
              className="w-100"
              rows={3}
              value={system.wkt ?? ''}
              placeholder={translate('systemWktPlaceholder')}
              onChange={event => { updateSystem(index, { wkt: event.target.value }) }}
            />
            <p className="hint">{translate('systemWktHint')}</p>
          </div>
        ))}

        <SettingRow label={translate('addSystem')} flow="wrap">
          <Select
            size="sm"
            value=""
            onChange={(event, value) => { addPreset((value ?? event?.target?.value) as string) }}
          >
            <Option value="">{translate('choosePreset')}</Option>
            {COORDINATE_SYSTEM_PRESETS.map(preset => (
              <Option key={preset.id} value={preset.id}>{preset.label}</Option>
            ))}
          </Select>
        </SettingRow>

        <SettingRow label={translate('defaultCoordinateSystem')} flow="wrap">
          <Select
            size="sm"
            value={config?.defaultCoordinateSystemId}
            onChange={(event, value) => {
              setValue('defaultCoordinateSystemId', (value ?? event?.target?.value) as string)
            }}
          >
            {systems.map(system => (
              <Option key={system.id} value={system.id}>{system.label}</Option>
            ))}
          </Select>
        </SettingRow>
      </SettingSection>

      <SettingSection title={translate('sectionNavigation')}>
        <SettingRow label={translate('zoomScale')} flow="wrap">
          <NumericInput
            size="sm"
            className="w-100"
            min={1}
            step={500}
            value={config?.zoomScale ?? 2500}
            onChange={value => { setValue('zoomScale', value) }}
          />
          <p className="hint">{translate('zoomScaleHint')}</p>
        </SettingRow>
        <SettingRow label={translate('keepPreviousResults')}>
          <Switch
            checked={config?.keepPreviousResults === true}
            onChange={(event, checked) => { setValue('keepPreviousResults', checked ?? event.target.checked) }}
          />
        </SettingRow>
        <SettingRow label={translate('openMapPopup')}>
          <Switch
            checked={config?.openMapPopup !== false}
            onChange={(event, checked) => { setValue('openMapPopup', checked ?? event.target.checked) }}
          />
        </SettingRow>
        <SettingRow label={translate('showResultPanel')}>
          <Switch
            checked={config?.showResultPanel !== false}
            onChange={(event, checked) => { setValue('showResultPanel', checked ?? event.target.checked) }}
          />
        </SettingRow>
      </SettingSection>

      <SettingSection title={translate('sectionMarker')}>
        <SettingRow label={translate('markerColor')}>
          <ColorPicker
            color={config?.marker?.color ?? '#e60049'}
            onChange={(color: string) => { setNested(['marker', 'color'], color) }}
          />
        </SettingRow>
        <SettingRow label={translate('markerSize')}>
          <NumericInput
            size="sm"
            min={4}
            max={48}
            step={1}
            value={config?.marker?.size ?? 12}
            onChange={value => { setNested(['marker', 'size'], value) }}
          />
        </SettingRow>
        <SettingRow label={translate('markerOutlineColor')}>
          <ColorPicker
            color={config?.marker?.outlineColor ?? '#ffffff'}
            onChange={(color: string) => { setNested(['marker', 'outlineColor'], color) }}
          />
        </SettingRow>
        <SettingRow label={translate('markerOutlineWidth')}>
          <NumericInput
            size="sm"
            min={0}
            max={10}
            step={0.5}
            value={config?.marker?.outlineWidth ?? 1.5}
            onChange={value => { setNested(['marker', 'outlineWidth'], value) }}
          />
        </SettingRow>
      </SettingSection>

      <SettingSection title={translate('sectionStreetView')}>
        <SettingRow label={translate('streetViewEnabled')}>
          <Switch
            checked={streetView?.enabled !== false}
            onChange={(event, checked) => { setNested(['streetView', 'enabled'], checked ?? event.target.checked) }}
          />
        </SettingRow>
        {streetView?.enabled !== false && (
          <React.Fragment>
            <SettingRow label={translate('streetViewMode')} flow="wrap">
              <Select
                size="sm"
                value={streetView?.mode ?? StreetViewMode.PopupWindow}
                onChange={(event, value) => {
                  setNested(['streetView', 'mode'], (value ?? event?.target?.value) as StreetViewMode)
                }}
              >
                <Option value={StreetViewMode.PopupWindow}>{translate('streetViewModePopupWindow')}</Option>
                <Option value={StreetViewMode.Modal}>{translate('streetViewModeModal')}</Option>
                <Option value={StreetViewMode.NewTab}>{translate('streetViewModeNewTab')}</Option>
              </Select>
            </SettingRow>
            <SettingRow label={translate('streetViewAutoOpen')}>
              <Switch
                checked={streetView?.autoOpen === true}
                onChange={(event, checked) => {
                  setNested(['streetView', 'autoOpen'], checked ?? event.target.checked)
                }}
              />
            </SettingRow>
            {streetView?.mode === StreetViewMode.PopupWindow && (
              <SettingRow label={translate('streetViewWindowSize')} flow="wrap">
                <div className="inline-fields w-100">
                  <div>
                    <Label className="sub-label">{translate('streetViewWindowWidth')}</Label>
                    <NumericInput
                      size="sm"
                      className="w-100"
                      min={320}
                      max={3840}
                      step={50}
                      value={streetView?.windowWidth ?? 900}
                      onChange={value => { setNested(['streetView', 'windowWidth'], value) }}
                    />
                  </div>
                  <div>
                    <Label className="sub-label">{translate('streetViewWindowHeight')}</Label>
                    <NumericInput
                      size="sm"
                      className="w-100"
                      min={240}
                      max={2160}
                      step={50}
                      value={streetView?.windowHeight ?? 600}
                      onChange={value => { setNested(['streetView', 'windowHeight'], value) }}
                    />
                  </div>
                </div>
                <p className="hint">{translate('streetViewPopupHint')}</p>
              </SettingRow>
            )}
            {streetView?.mode !== StreetViewMode.NewTab && (
              <SettingRow label={translate('streetViewApiKey')} flow="wrap">
                <TextInput
                  size="sm"
                  className="w-100"
                  value={streetView?.apiKey ?? ''}
                  placeholder={translate('streetViewApiKeyPlaceholder')}
                  onChange={event => { setNested(['streetView', 'apiKey'], event.target.value) }}
                />
                <p className="hint">{translate('streetViewApiKeyHint')}</p>
              </SettingRow>
            )}
            <SettingRow label={translate('streetViewHeading')}>
              <NumericInput
                size="sm"
                min={-360}
                max={360}
                step={10}
                value={streetView?.heading ?? 0}
                onChange={value => { setNested(['streetView', 'heading'], value) }}
              />
            </SettingRow>
            <SettingRow label={translate('streetViewPitch')}>
              <NumericInput
                size="sm"
                min={-90}
                max={90}
                step={5}
                value={streetView?.pitch ?? 0}
                onChange={value => { setNested(['streetView', 'pitch'], value) }}
              />
            </SettingRow>
            <SettingRow label={translate('streetViewFov')}>
              <NumericInput
                size="sm"
                min={10}
                max={100}
                step={5}
                value={streetView?.fov ?? 90}
                onChange={value => { setNested(['streetView', 'fov'], value) }}
              />
            </SettingRow>
          </React.Fragment>
        )}
      </SettingSection>

      <SettingSection title={translate('sectionValidation')}>
        <SettingRow label={translate('warnOutsideExtent')}>
          <Switch
            checked={config?.validation?.warnOutsideExtent === true}
            onChange={(event, checked) => {
              setNested(['validation', 'warnOutsideExtent'], checked ?? event.target.checked)
            }}
          />
        </SettingRow>
        {config?.validation?.warnOutsideExtent && (
          <React.Fragment>
            <SettingRow label={translate('extentLabel')} flow="wrap">
              <TextInput
                size="sm"
                className="w-100"
                value={config?.validation?.extentLabel ?? ''}
                onChange={event => { setNested(['validation', 'extentLabel'], event.target.value) }}
              />
            </SettingRow>
            <SettingRow flow="wrap">
              <p className="hint">{translate('extentHint')}</p>
              <div className="inline-fields w-100">
                {(['xmin', 'ymin', 'xmax', 'ymax'] as const).map(key => (
                  <div key={key}>
                    <Label className="sub-label">{translate(`extent_${key}`)}</Label>
                    <NumericInput
                      size="sm"
                      className="w-100"
                      value={config?.validation?.extent?.[key] ?? 0}
                      onChange={value => { setNested(['validation', 'extent', key], value) }}
                    />
                  </div>
                ))}
              </div>
            </SettingRow>
          </React.Fragment>
        )}
      </SettingSection>
    </div>
  )
}

/** Evita ids duplicados al agregar dos veces el mismo sistema predefinido. */
function uniqueId (baseId: string, systems: CoordinateSystem[]): string {
  if (!systems.some(system => system.id === baseId)) return baseId
  let index = 2
  while (systems.some(system => system.id === `${baseId}-${index}`)) index++
  return `${baseId}-${index}`
}
