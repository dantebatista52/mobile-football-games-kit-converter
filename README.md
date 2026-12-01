# Mobile Football Games Kit Converter — by Kits PLS Argentina

### 🌐 [Abrir la web: dantebatista52.github.io/mobile-football-games-kit-converter](https://dantebatista52.github.io/mobile-football-games-kit-converter/)

Herramienta web para convertir kits de fútbol entre distintos videojuegos. Utiliza un motor **Photopea** embebido (`iframe`), controlado mediante `postMessage` y ExtendScript, con una interfaz construida con **Tailwind CSS** y soporte para **tema claro/oscuro**.

El flujo es guiado: **primero se selecciona el modo de conversión y luego se cargan los archivos PNG**.

---

## Modos de conversión soportados

| Modo | Plantilla | Descripción |
| --- | --- | --- |
| **PES 21 → PLS** (Pro League Soccer) | `template-pes2021-pls.psd` | Inserta el kit PNG en Base64, renombra la capa a `kit_pes2021` y ejecuta las acciones `Torso`, `Pantalones` y `Medias`. |
| **PES 21 → Football League** | `template-pes2021-fl.psd` | Igual que el anterior, y además habilita un panel interactivo para ajustar visibilidad y color de las capas `CuerpoCompleto`, `Pantalón` y `Torso`. |
| **FIFA 16 → Football League** | `template-fifa16-fl.psd` | Flujo dual obligatorio en orden (tren superior y luego tren inferior). Ver detalle abajo. |
| **PES 21 → FTS 15** (First Touch Soccer 15) | `template-pes2021-fts.psd` | Convierte el kit (`Torso`, `Pantalones 1`, `Medias`, `Dorsales`), genera la vista previa y permite cambiar en tiempo real el color de `Dorsal camiseta` y `Dorsal pantalones`. |

### Detalle: FIFA 16 → Football League

1. Primero se carga el PNG del **tren superior** (capa renombrada a `torso_fifa16`, centrada en `X: 256 px`, `Y: 250 px`).
2. Luego se habilita y carga el PNG del **tren inferior** (capa renombrada a `shorts_fifa16`, centrada en `X: 256 px`, `Y: 640 px`).
3. Se carga `Convertir FIFA16 a FL.atn`, se ejecuta la acción `Convertir` y se exporta el resultado en PNG.

---

## Flujo de uso

1. **Entrá a la web:** [dantebatista52.github.io/mobile-football-games-kit-converter](https://dantebatista52.github.io/mobile-football-games-kit-converter/)
2. **Elegí el modo de conversión** desde la barra superior (o mediante el parámetro `?mode=` en la URL).
3. **Seleccioná el/los kit(s) en PNG** según el modo elegido. En **FIFA 16 → Football League**, subí primero el tren superior y después el tren inferior.
4. **Hacé clic en `Convertir Kit`** y esperá a que finalice el procesamiento en el motor.
5. **Ajustá los detalles (si aplica)** en los paneles de capas de Football League o de dorsales de FTS 15, revisá la vista previa y descargá el PNG resultante.

---

## Estructura del proyecto

```text
.
├── index.html   # Interfaz principal, barra de modos, paneles interactivos y barra lateral
├── app.js       # Control de estado, flujo modo -> archivo(s), tema y comunicación con Photopea
├── modes.js     # Definición de modos, pipelines Base64/ExtendScript y ajuste de capas/dorsales
└── assets/      # Plantillas (.psd) y conjuntos de acciones (.atn) de cada modo
```

### Archivos esperados en `./assets/`

| Modo | Plantilla | Acciones |
| --- | --- | --- |
| PES 21 → PLS | `template-pes2021-pls.psd` | `Convertir-PES21-a-PLS.atn` |
| PES 21 → Football League | `template-pes2021-fl.psd` | `Convertir PES21 a FL.atn` |
| FIFA 16 → Football League | `template-fifa16-fl.psd` | `Convertir FIFA16 a FL.atn` |
| PES 21 → FTS 15 | `template-pes2021-fts.psd` | `Convertir PES21 a FTS.atn` |

---

## Ejecución local

Si querés correr el proyecto en tu computadora, tené en cuenta que la app hace `fetch()` sobre los archivos `.psd` y `.atn` de `./assets/`. Por eso hay que servirlo con un servidor HTTP local (por ejemplo **Live Server** en VS Code, **XAMPP** o `npx serve`) en lugar de abrir `index.html` directamente con `file://`.

```bash
npx serve .
```

---

## Canales y comunidad — Kits PLS Argentina

- **YouTube:** [@kitsplsargentina](https://www.youtube.com/@kitsplsargentina)
- **Instagram:** [@kits.plsargentina](https://www.instagram.com/kits.plsargentina/)
- **Twitter / X:** [@byDante18](https://x.com/byDante18)
- **Facebook:** [Kits PLS Argentina](https://www.facebook.com/profile.php?id=100063734421389&locale=es_LA)
- **Blog:** [Kits para PLS y PKS by Kits PLS Argentina](https://kitsparaplsypksbykitsplsargentina.blogspot.com/)
