/** Imagen para compartir (Open Graph): titular, lema y la aplicación sobre la luz morada de la web. */
import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const tamanoOg = { width: 1200, height: 630 }


const LOGO =
  'M 107.00 89.01 L 107.00 34.00 A 13.00 13.00 0 0 1 126.50 22.74 L 200.64 65.55 A 31.00 31.00 0 0 1 216.14 92.39 L 216.14 178.00 A 13.00 13.00 0 0 1 196.64 189.26 L 49.86 104.52 L 49.86 167.61 A 5.00 5.00 0 0 0 52.36 171.94 L 107.00 203.48 L 107.00 155.98 L 133.00 170.99 L 133.00 226.00 A 13.00 13.00 0 0 1 113.50 237.26 L 39.36 194.45 A 31.00 31.00 0 0 1 23.86 167.61 L 23.86 82.00 A 13.00 13.00 0 0 1 43.36 70.74 L 190.14 155.48 L 190.14 92.39 A 5.00 5.00 0 0 0 187.64 88.06 L 133.00 56.52 L 133.00 104.02 Z'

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
            background: 'radial-gradient(closest-side, rgba(95,75,242,0.95) 0%, rgba(61,99,245,0.45) 50%, rgba(0,0,0,0) 100%)',
          }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '56px 64px 0' }}>
          <svg width="40" height="44" viewBox="0 0 240 260">
            <path d={LOGO} fill="#ffffff" />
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
