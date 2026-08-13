# coordenadasSIG

Extensiones para **ArcGIS Experience Builder** (Developer Edition) orientadas a la navegacion
por coordenadas en Ecuador.

## Widgets

| Widget | Descripcion |
| --- | --- |
| [`ir-a-coordenadas`](widgets/ir-a-coordenadas) | Navega el mapa a una ubicacion indicada por coordenadas proyectadas (UTM, TMQ u otro sistema configurable), por latitud/longitud o pegando texto y enlaces de Google Maps. Incluye boton para abrir Google Street View en el punto ubicado. |

## Uso

Este repositorio sigue la estructura de repositorio de extensiones de Experience Builder
(`manifest.json` con `"type": "exb-web-extension-repo"`), la misma que usa el repositorio
oficial de ejemplos [arcgis-experience-builder-sdk-resources](https://github.com/Esri/arcgis-experience-builder-sdk-resources).

Puede clonarlo completo dentro de `client`:

```sh
cd <ruta-a-exb>/client
git clone https://github.com/wbastidas/coordenadasSIG.git coordenadas-sig
```

O copiar solo el widget que necesite a sus extensiones:

```sh
cp -r widgets/ir-a-coordenadas <ruta-a-exb>/client/your-extensions/widgets/
```

Reinicie la compilacion del cliente (`npm start` en `client`) y el widget aparecera en el
constructor entre los widgets personalizados.

Desarrollado y probado contra la version **1.21** del SDK de Experience Builder.

## Licencia

Apache License 2.0.
