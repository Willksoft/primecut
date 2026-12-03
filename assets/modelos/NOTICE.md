# Modelos y librerías de «Quitar fondo»

Todo lo que viaja con la aplicación para recortar personas tiene licencia permisiva (Apache-2.0 o MIT). No se usa
ningún modelo con licencia GPL ni de uso no comercial (por ejemplo, los pesos de Robust Video Matting son GPL-3.0 y
por eso **no** se usan).

## `modnet.onnx` (12,4 MB)

- **Qué es:** MODNet, «Trimap-Free Portrait Matting in Real Time» (Ke et al., AAAI 2022): recorte de retrato con
  transparencia suave (pelo, manos, telas finas) sin necesidad de pistas del usuario.
- **Origen:** https://github.com/ZHKKKe/MODNet (código y pesos preentrenados).
  Exportación a ONNX: https://huggingface.co/Xenova/modnet (`onnx/model.onnx`, la de precisión completa).
- **Licencia:** Apache License 2.0 (https://github.com/ZHKKKe/MODNet/blob/master/LICENSE). Se puede usar, modificar y
  repartir, también en proyectos comerciales y de código abierto, conservando este aviso.
- **Cambio hecho aquí:** los pesos (92 tensores grandes) se guardan en fp16 y el grafo los pasa a fp32 al cargar
  (`tools/reducir-modnet.py`). Es el mismo modelo con la mitad de tamaño (25,9 MB → 12,4 MB); la diferencia con el
  original es de 0,0002 de media en el alfa (de 0 a 1) y no cambia la velocidad, porque la cuenta se hace igual en fp32.

## ONNX Runtime (`Microsoft.ML.OnnxRuntime` 1.22.1)

- **Qué es:** el motor que ejecuta el modelo en la CPU, sin conexión y sin GPU.
- **Origen:** https://github.com/microsoft/onnxruntime (paquete NuGet `Microsoft.ML.OnnxRuntime`).
- **Licencia:** MIT. Añade a la aplicación unos 12,4 MB (`onnxruntime.dll` de win-x64) y 0,2 MB de la parte administrada.

## Filtro guiado y mezcla entre cuadros

Implementación propia en `src/PrimeCut.Engine/MattePixels.cs`. El filtro guiado es el de He, Sun y Tang
(«Guided Image Filtering», ECCV 2010 / TPAMI 2013); aquí solo se usa su idea, sin código de terceros.

## Lo que se evaluó y no se incluye

| Candidato | Licencia | Motivo de no usarlo |
|---|---|---|
| Robust Video Matting | GPL-3.0 | La licencia no permite abrir el código con otra más permisiva |
| u²-netp (`u2netp.onnx`) | Apache-2.0 | Segmenta objetos, no hace transparencia fina: bordes duros y recortes de más |
| MediaPipe Selfie Segmentation | Apache-2.0 | Muy rápida pero 256×256: sin pelo ni dedos; sirve para saber dónde hay una persona, no para recortarla |
| PP-HumanSeg (v2 lite, 192×192) | Apache-2.0 | Máscara de baja resolución y poco segura con pelo suelto y manos |

La comparación con números y cuadros está en `docs/QUITAR-FONDO.md`.
