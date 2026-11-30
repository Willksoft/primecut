/** Lectura por rangos de un archivo, sin cargarlo entero en memoria. */
export interface ByteSource {
  size: number
  read(start: number, end: number): Promise<ArrayBuffer>
}

export function urlSource(url: string, size: number): ByteSource {
  return {
    size,
    async read(start, end) {
      const response = await fetch(url, { headers: { Range: `bytes=${start}-${end - 1}` } })
      if (response.status !== 206 && response.status !== 200) throw new Error(`No se pudo leer el video (${response.status})`)
      return response.arrayBuffer()
    },
  }
}

const BLOCK = 2 * 1024 * 1024

/** Guarda los últimos bloques leídos: las muestras vecinas salen de memoria. */
export class BlockCache {
  private blocks = new Map<number, Promise<Uint8Array>>()

  constructor(private source: ByteSource) {}

  private block(index: number): Promise<Uint8Array> {
    let block = this.blocks.get(index)
    if (block) {
      this.blocks.delete(index) // se reinserta como el más reciente
    } else {
      const start = index * BLOCK
      block = this.source.read(start, Math.min(this.source.size, start + BLOCK)).then((b) => new Uint8Array(b))
      block.catch(() => this.blocks.delete(index))
    }
    this.blocks.set(index, block)
    if (this.blocks.size > 12) this.blocks.delete(this.blocks.keys().next().value!)
    return block
  }

  async bytes(offset: number, size: number): Promise<Uint8Array> {
    const first = Math.floor(offset / BLOCK)
    const last = Math.floor((offset + size - 1) / BLOCK)
    const result = new Uint8Array(size)
    for (let i = first; i <= last; i++) {
      const block = await this.block(i)
      const from = Math.max(offset, i * BLOCK)
      const to = Math.min(offset + size, i * BLOCK + block.length)
      result.set(block.subarray(from - i * BLOCK, to - i * BLOCK), from - offset)
    }
    return result
  }
}
