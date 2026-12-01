async function runPes21Conversion({
  ppWin,
  ppOrigin,
  kitDataUrl,
  actionsBuffer,
  setStatus,
  delay,
  actionSetName,
  actions = ["Torso", "Pantalones", "Medias"],
  sourceLayerName = "kit_pes2021",
  baseLayerName = "Base",
  fillBase = true,
  exportPng = true
}) {
  setStatus("Insertando kit en Base64...");
  ppWin.postMessage(`
    (function() {
      try {
        if (app.documents.length === 0) {
          app.echoToOE("ERROR_PP:No hay plantilla abierta");
          return;
        }

        var docBase = app.documents[0];
        app.activeDocument = docBase;

        for (var k = 0; k < docBase.artLayers.length; k++) {
          if (docBase.artLayers[k].name === ${JSON.stringify(sourceLayerName)}) {
            docBase.artLayers[k].name = "kit_template_viejo";
            docBase.artLayers[k].visible = false;
          }
        }

        app.open(${JSON.stringify(kitDataUrl)}, null, true);
        try {
          app.executeAction(charIDToTypeID("Plc "), undefined, DialogModes.NO);
        } catch (eConfirm) {}
      } catch (e) {
        app.echoToOE("ERROR_PP:" + e.message);
      }
    })();
  `, ppOrigin);

  await delay(1300);

  setStatus(`Preparando capa ${sourceLayerName}...`);
  ppWin.postMessage(`
    (function() {
      try {
        var docBase = app.documents[0];
        app.activeDocument = docBase;

        var capaKit = null;
        for (var i = 0; i < docBase.artLayers.length; i++) {
          if (docBase.artLayers[i].name === "image") {
            capaKit = docBase.artLayers[i];
            break;
          }
        }

        if (!capaKit) {
          capaKit = docBase.activeLayer || docBase.artLayers[0];
        }

        docBase.activeLayer = capaKit;
        try {
          capaKit.rasterize(RasterizeType.ENTIRELAYER);
        } catch (eRast) {}

        capaKit = docBase.activeLayer;
        capaKit.name = ${JSON.stringify(sourceLayerName)};
        capaKit.visible = true;

        try {
          capaKit.move(docBase.layers[0], ElementPlacement.PLACEBEFORE);
        } catch (eMove) {}

        docBase.activeLayer = capaKit;
      } catch (e) {
        app.echoToOE("ERROR_PP:" + e.message);
      }
    })();
  `, ppOrigin);

  await delay(600);

  setStatus("Añadiendo acciones de conversión...");
  ppWin.postMessage(actionsBuffer.slice(0), ppOrigin);
  await delay(900);

  setStatus(`Ejecutando acciones (${actions.join(", ")})...`);
  ppWin.postMessage(`
    (function() {
      try {
        var docBase = app.documents[0];
        app.activeDocument = docBase;

        var nombreConjuntoAcciones = ${JSON.stringify(actionSetName)};
        var nombreCapaBase = ${JSON.stringify(baseLayerName)};
        var listaAcciones = ${JSON.stringify(actions)};
        var rellenarBase = ${JSON.stringify(fillBase)};
        var exportarFinal = ${JSON.stringify(exportPng)};

        var capaKit = docBase.artLayers.getByName(${JSON.stringify(sourceLayerName)});
        capaKit.visible = true;
        docBase.activeLayer = capaKit;

        for (var a = 0; a < listaAcciones.length; a++) {
          app.doAction(listaAcciones[a], nombreConjuntoAcciones);
        }

        if (rellenarBase) {
          try {
            var capaBase = docBase.artLayers.getByName(nombreCapaBase);
            docBase.activeLayer = capaBase;
            docBase.selection.selectAll();
            docBase.selection.fill(app.foregroundColor, ColorBlendMode.NORMAL, 100, false);
            docBase.selection.deselect();
          } catch (eBase) {}
        }

        if (exportarFinal) {
          docBase.saveToOE("png");
        }
      } catch (e) {
        app.echoToOE("ERROR_PP:" + e.message);
      }
    })();
  `, ppOrigin);
}

function applyFtsDorsalColors({ ppWin, ppOrigin, shirtHex, shortsHex }) {
  ppWin.postMessage(`
    (function() {
      try {
        if (app.documents.length === 0) {
          app.echoToOE("ERROR_PP:No hay documento abierto");
          return;
        }

        var docBase = app.documents[0];
        app.activeDocument = docBase;

        function hexToSolidColor(hex) {
          var clean = String(hex || "#ffffff").replace("#", "");
          if (clean.length !== 6) clean = "ffffff";
          var col = new SolidColor();
          col.rgb.red = parseInt(clean.substring(0, 2), 16);
          col.rgb.green = parseInt(clean.substring(2, 4), 16);
          col.rgb.blue = parseInt(clean.substring(4, 6), 16);
          return col;
        }

        // Equivale a Ctrl/Cmd + clic en la miniatura de la capa: selecciona solo sus píxeles opacos
        function seleccionarPixelesDeCapaActual() {
          var desc = new ActionDescriptor();
          var refSel = new ActionReference();
          refSel.putProperty(charIDToTypeID("Chnl"), charIDToTypeID("fsel"));
          desc.putReference(charIDToTypeID("null"), refSel);

          var refChnl = new ActionReference();
          refChnl.putEnumerated(
            charIDToTypeID("Chnl"),
            charIDToTypeID("Chnl"),
            charIDToTypeID("Trsp")
          );
          desc.putReference(charIDToTypeID("T   "), refChnl);

          app.executeAction(charIDToTypeID("set "), desc, DialogModes.NO);
        }

        function pintarPixelesDeCapa(nombreCapa, hexColor) {
          var capa = null;
          try {
            capa = docBase.artLayers.getByName(nombreCapa);
          } catch (eGet) {
            return;
          }
          if (!capa) return;

          capa.visible = true;
          docBase.activeLayer = capa;

          try {
            capa.rasterize(RasterizeType.ENTIRELAYER);
          } catch (eRast) {}

          try {
            docBase.selection.deselect();
          } catch (eDes) {}

          try {
            seleccionarPixelesDeCapaActual();
            var solid = hexToSolidColor(hexColor);
            app.foregroundColor = solid;
            docBase.selection.fill(solid, ColorBlendMode.NORMAL, 100, false);
          } catch (eSel) {
            // Sin píxeles seleccionables en la capa
          } finally {
            try {
              docBase.selection.deselect();
            } catch (eEnd) {}
          }
        }

        pintarPixelesDeCapa("Dorsal camiseta", ${JSON.stringify(shirtHex)});
        pintarPixelesDeCapa("Dorsal pantalones", ${JSON.stringify(shortsHex)});

        docBase.saveToOE("png");
      } catch (e) {
        app.echoToOE("ERROR_PP:" + e.message);
      }
    })();
  `, ppOrigin);
}

function applyLayerColors({ ppWin, ppOrigin, layerUpdates }) {
  ppWin.postMessage(`
    (function() {
      try {
        if (app.documents.length === 0) {
          app.echoToOE("ERROR_PP:No hay documento abierto");
          return;
        }

        var docBase = app.documents[0];
        app.activeDocument = docBase;
        var updates = ${JSON.stringify(layerUpdates)};

        function hexToSolidColor(hex) {
          var clean = String(hex || "#ffffff").replace("#", "");
          if (clean.length !== 6) clean = "ffffff";
          var col = new SolidColor();
          col.rgb.red = parseInt(clean.substring(0, 2), 16);
          col.rgb.green = parseInt(clean.substring(2, 4), 16);
          col.rgb.blue = parseInt(clean.substring(4, 6), 16);
          return col;
        }

        function seleccionarPixelesDeCapaActual() {
          var desc = new ActionDescriptor();
          var refSel = new ActionReference();
          refSel.putProperty(charIDToTypeID("Chnl"), charIDToTypeID("fsel"));
          desc.putReference(charIDToTypeID("null"), refSel);

          var refChnl = new ActionReference();
          refChnl.putEnumerated(
            charIDToTypeID("Chnl"),
            charIDToTypeID("Chnl"),
            charIDToTypeID("Trsp")
          );
          desc.putReference(charIDToTypeID("T   "), refChnl);

          app.executeAction(charIDToTypeID("set "), desc, DialogModes.NO);
        }

        for (var u = 0; u < updates.length; u++) {
          var item = updates[u];
          var capa = null;
          try {
            capa = docBase.artLayers.getByName(item.name);
          } catch (eGet) {
            continue;
          }
          if (!capa) continue;

          if (typeof item.visible === "boolean") {
            capa.visible = item.visible;
          }

          if (item.applyColor && capa.visible) {
            docBase.activeLayer = capa;
            try {
              capa.rasterize(RasterizeType.ENTIRELAYER);
            } catch (eRast) {}

            try {
              docBase.selection.deselect();
            } catch (eDes) {}

            try {
              seleccionarPixelesDeCapaActual();
              var solid = hexToSolidColor(item.color);
              app.foregroundColor = solid;
              docBase.selection.fill(solid, ColorBlendMode.NORMAL, 100, false);
            } catch (eSel) {
              // Sin píxeles seleccionables en la capa
            } finally {
              try {
                docBase.selection.deselect();
              } catch (eEnd) {}
            }
          }
        }

        docBase.saveToOE("png");
      } catch (e) {
        app.echoToOE("ERROR_PP:" + e.message);
      }
    })();
  `, ppOrigin);
}

const CONVERSION_MODES = {
  "pes21-pls": {
    id: "pes21-pls",
    tabLabel: "PES 21 → PLS",
    badge: "PRO LEAGUE SOCCER",
    title: "Convertir Kit: PES 2021 a Pro League Soccer",
    description:
      "Inserta el kit PNG en Base64, lo renombra a kit_pes2021 y ejecuta Torso, Pantalones y Medias.",
    templateUrl: "./assets/template-pes2021-pls.psd",
    actionsUrl: "./assets/Convertir-PES21-a-PLS.atn",

    async executeConversion(ctx) {
      await runPes21Conversion({
        ...ctx,
        actionSetName: "Convertir PES21 a PLS",
        actions: ["Torso", "Pantalones", "Medias"],
        fillBase: true,
        exportPng: true
      });
    }
  },

  "pes21-fl": {
    id: "pes21-fl",
    tabLabel: "PES 21 → Football League",
    badge: "FOOTBALL LEAGUE",
    title: "Convertir Kit: PES 2021 a Football League",
    description:
      "Inserta el kit PNG en Base64, lo renombra a kit_pes2021 y ejecuta Torso, Pantalones y Medias para Football League.",
    templateUrl: "./assets/template-pes2021-fl.psd",
    actionsUrl: "./assets/Convertir PES21 a FL.atn",

    async executeConversion(ctx) {
      await runPes21Conversion({
        ...ctx,
        actionSetName: "Convertir PES21 a FL",
        actions: ["Torso", "Pantalones", "Medias"],
        fillBase: true,
        exportPng: true
      });
    }
  },

  "fifa16-fl": {
    id: "fifa16-fl",
    tabLabel: "FIFA 16 → Football League",
    badge: "FOOTBALL LEAGUE",
    title: "Convertir Kit: FIFA 16 a Football League",
    description:
      "Cargá primero el tren superior (torso_fifa16) y luego el tren inferior (shorts_fifa16) para ejecutar la acción Convertir.",
    templateUrl: "./assets/template-fifa16-fl.psd",
    actionsUrl: "./assets/Convertir FIFA16 a FL.atn",
    requiresDualKit: true,

    async executeConversion({
      ppWin,
      ppOrigin,
      torsoDataUrl,
      shortsDataUrl,
      actionsBuffer,
      setStatus,
      delay
    }) {
      if (!torsoDataUrl || !shortsDataUrl) {
        throw new Error("Debés cargar primero el tren superior y luego el tren inferior.");
      }

      async function insertarCapaBase64(dataUrl, nombreCapaFinal, centerX, centerY) {
        ppWin.postMessage(`
          (function() {
            try {
              if (app.documents.length === 0) {
                app.echoToOE("ERROR_PP:No hay plantilla abierta");
                return;
              }

              var docBase = app.documents[0];
              app.activeDocument = docBase;

              for (var k = 0; k < docBase.artLayers.length; k++) {
                if (docBase.artLayers[k].name === ${JSON.stringify(nombreCapaFinal)}) {
                  docBase.artLayers[k].name = "capa_previa_" + k;
                  docBase.artLayers[k].visible = false;
                }
              }

              app.open(${JSON.stringify(dataUrl)}, null, true);
              try {
                app.executeAction(charIDToTypeID("Plc "), undefined, DialogModes.NO);
              } catch (eConfirm) {}
            } catch (e) {
              app.echoToOE("ERROR_PP:" + e.message);
            }
          })();
        `, ppOrigin);

        await delay(1300);

        ppWin.postMessage(`
          (function() {
            try {
              var docBase = app.documents[0];
              app.activeDocument = docBase;

              var capaNueva = null;
              for (var i = 0; i < docBase.artLayers.length; i++) {
                if (docBase.artLayers[i].name === "image") {
                  capaNueva = docBase.artLayers[i];
                  break;
                }
              }

              if (!capaNueva) {
                capaNueva = docBase.activeLayer || docBase.artLayers[0];
              }

              docBase.activeLayer = capaNueva;
              try {
                capaNueva.rasterize(RasterizeType.ENTIRELAYER);
              } catch (eRast) {}

              capaNueva = docBase.activeLayer;
              capaNueva.name = ${JSON.stringify(nombreCapaFinal)};
              capaNueva.visible = true;

              try {
                capaNueva.move(docBase.layers[0], ElementPlacement.PLACEBEFORE);
              } catch (eMove) {}

              // Posicionar según el centro de la capa: X = centerX, Y = centerY
              var b = capaNueva.bounds;
              var currentCenterX = (b[0].value + b[2].value) / 2;
              var currentCenterY = (b[1].value + b[3].value) / 2;
              var dx = ${Number(centerX)} - currentCenterX;
              var dy = ${Number(centerY)} - currentCenterY;

              if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
                capaNueva.translate(dx, dy);
              }

              docBase.activeLayer = capaNueva;
            } catch (e) {
              app.echoToOE("ERROR_PP:" + e.message);
            }
          })();
        `, ppOrigin);

        await delay(600);
      }

      setStatus("Insertando y centrando tren superior (torso_fifa16) en X:256, Y:250...");
      await insertarCapaBase64(torsoDataUrl, "torso_fifa16", 256, 250);

      setStatus("Insertando y centrando tren inferior (shorts_fifa16) en X:256, Y:640...");
      await insertarCapaBase64(shortsDataUrl, "shorts_fifa16", 256, 640);

      setStatus("Añadiendo acción Convertir FIFA16 a FL...");
      ppWin.postMessage(actionsBuffer.slice(0), ppOrigin);
      await delay(900);

      setStatus("Ejecutando acción Convertir...");
      ppWin.postMessage(`
        (function() {
          try {
            var docBase = app.documents[0];
            app.activeDocument = docBase;

            app.doAction("Convertir", "Convertir FIFA16 a FL");
            docBase.saveToOE("png");
          } catch (e) {
            app.echoToOE("ERROR_PP:" + e.message);
          }
        })();
      `, ppOrigin);
    }
  },

  "pes21-fts15": {
    id: "pes21-fts15",
    tabLabel: "PES 21 → FTS 15",
    badge: "FIRST TOUCH SOCCER 15",
    title: "Convertir Kit: PES 2021 a FTS 15",
    description:
      "Convierte kits de PES 2021 a FTS 15, genera vista previa y permite ajustar los colores de Dorsal camiseta y Dorsal pantalones.",
    templateUrl: "./assets/template-pes2021-fts.psd",
    actionsUrl: "./assets/Convertir PES21 a FTS.atn",

    async executeConversion(ctx) {
      await runPes21Conversion({
        ...ctx,
        actionSetName: "Convertir PES21 a FTS",
        actions: ["Torso", "Pantalones 1", "Medias", "Dorsales"],
        fillBase: false,
        exportPng: false
      });

      await ctx.delay(900);
      ctx.setStatus("Aplicando color inicial a dorsales y generando vista previa...");

      applyFtsDorsalColors({
        ppWin: ctx.ppWin,
        ppOrigin: ctx.ppOrigin,
        shirtHex: ctx.shirtColor,
        shortsHex: ctx.shortsColor
      });
    }
  }
};

const DEFAULT_MODE_ID = "pes21-pls";
