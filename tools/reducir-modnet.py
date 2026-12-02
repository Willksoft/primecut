"""
Reduce el modelo MODNet para que viaje con la aplicación: los pesos grandes se guardan en fp16 y el grafo los pasa
a fp32 al cargar (un nodo Cast que onnxruntime pliega al optimizar). Mismo modelo, la mitad de tamaño y la misma
velocidad: no se usa fp16 para la cuenta, que en una CPU normal es más lenta.

Uso (solo hace falta para volver a generar assets/modelos/modnet.onnx; el resultado ya está en el repositorio):

    pip install onnx numpy
    python tools/reducir-modnet.py modnet_fp32.onnx assets/modelos/modnet.onnx

El original (Apache-2.0): https://huggingface.co/Xenova/modnet  ->  onnx/model.onnx  (25,9 MB)
Origen y licencias: assets/modelos/NOTICE.md
"""
import sys

import numpy as np
import onnx
from onnx import TensorProto, helper, numpy_helper

source, target = sys.argv[1], sys.argv[2]
model = onnx.load(source)
graph = model.graph
casts, kept, count = [], [], 0
for init in graph.initializer:
    if init.data_type == TensorProto.FLOAT and int(np.prod(init.dims)) >= 256:
        array = numpy_helper.to_array(init)
        half = array.astype(np.float16)
        # Lo que no cabe en fp16 se queda como está.
        if not np.isfinite(half).all() or (np.abs(array) > 60000).any():
            kept.append(init)
            continue
        name = init.name + '__f16'
        kept.append(numpy_helper.from_array(half, name))
        casts.append(helper.make_node('Cast', [name], [init.name], to=TensorProto.FLOAT, name='cast_' + init.name))
        count += 1
    else:
        kept.append(init)
del graph.initializer[:]
graph.initializer.extend(kept)
nodes = list(graph.node)
del graph.node[:]
# Los Cast van primero: así cada tensor existe antes de que lo use cualquier nodo.
graph.node.extend(casts + nodes)
onnx.checker.check_model(model)
onnx.save(model, target)
print(f'{count} tensores a fp16 -> {target}')
