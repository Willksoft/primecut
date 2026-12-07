import Link from 'next/link'

export default function NoEncontrada() {
  return (
    <section className="cabeza-pagina" style={{ textAlign: 'center' }}>
      <div className="luz luz--abajo" aria-hidden="true" />
      <div className="envoltura" style={{ position: 'relative', zIndex: 1 }}>
        <h1 style={{ marginInline: 'auto' }}>Esta página no existe</h1>
        <p className="entrada entrada--centro">Puede que el enlace esté mal escrito o que la página se haya movido.</p>
        <div className="portada__acciones">
          <Link className="boton boton--blanco" href="/">
            Ir al inicio
          </Link>
          <Link className="boton boton--borde" href="/funciones">
            Ver las funciones
          </Link>
        </div>
      </div>
    </section>
  )
}
