/** Imagen para compartir (Open Graph): titular, lema y la aplicación sobre la luz de la web. */
import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { TRAZO_LOGO, VISTA_LOGO } from './logo'

export const tamanoOg = { width: 1200, height: 630 }



export async function imagenOg({ titulo, subtitulo }: { titulo: string; subtitulo: string }) {
  const [negrita, media, app] = await Promise.all([
    readFile(join(process.cwd(), 'fuentes', 'dm-sans-latin-700-normal.woff')),
    readFile(join(process.cwd(), 'fuentes', 'dm-sans-latin-500-normal.woff')),
    readFile(join(process.cwd(), 'og', 'interfaz.jpg')),
  ])
  const captura = `data:image/jpeg;base64,${app.toString('base64')}`

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          background: '#000000',
          position: 'relative',
          fontFamily: 'DM Sans',
          color: '#f8f9fa',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 300,
            top: 140,
            width: 900,
            height: 700,
            borderRadius: 9999,
            background: 'radial-gradient(closest-side, rgba(150,120,255,0.85) 0%, rgba(90,200,255,0.4) 50%, rgba(0,0,0,0) 100%)',
          }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '56px 64px 0' }}>
          <svg width="38" height="44" viewBox={`0 0 ${VISTA_LOGO.ancho} ${VISTA_LOGO.alto}`}>
            <path d={TRAZO_LOGO} fill="#ffffff" />
          </svg>
          <div style={{ fontSize: 32, fontWeight: 700, letterSpacing: -0.6 }}>Prime Cut Pro</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', padding: '40px 64px 0', width: 560 }}>
          <div style={{ fontSize: titulo.length > 34 ? 60 : 76, fontWeight: 700, lineHeight: 1.02, letterSpacing: -3 }}>{titulo}</div>
          <div style={{ marginTop: 24, fontSize: 28, fontWeight: 500, color: 'rgba(255,255,255,0.72)', lineHeight: 1.35 }}>{subtitulo}</div>
        </div>
        {/* En ImageResponse no hay next/image: se usa img con la foto en base64. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt=""
          src={captura}
          width={760}
          height={465}
          style={{
            position: 'absolute',
            right: -190,
            bottom: -110,
            borderRadius: 18,
            boxShadow: '0 0 0 1px rgba(255,255,255,0.15), 0 30px 60px rgba(0,0,0,0.6)',
          }}
        />
      </div>
    ),
    {
      ...tamanoOg,
      fonts: [
        { name: 'DM Sans', data: negrita, weight: 700, style: 'normal' },
        { name: 'DM Sans', data: media, weight: 500, style: 'normal' },
      ],
    },
  )
}
