/** La puerta a los modelos 3D: leerlos casi nunca hace falta, así que su código se carga la primera vez. */
export const isModelFile = (file: File): boolean => /\.(glb|gltf|obj|stl)$/i.test(file.name)

export const insertModelFile = async (file: File, at: number): Promise<void> => (await import('./modelImport')).insertModelFile(file, at)

export const pickModel = async (at: number): Promise<void> => (await import('./modelImport')).pickModel(at)
