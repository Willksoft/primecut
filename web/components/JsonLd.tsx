import type { Thing, WithContext } from 'schema-dts'

/** Datos estructurados en una etiqueta <script>. Se escapa `<` para que nadie pueda cerrar la etiqueta. */
export function JsonLd({ datos }: { datos: WithContext<Thing> | WithContext<Thing>[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datos).replace(/</g, '\\u003c') }} />
}
