/** Módulo «Cámaras»: tipos, lentes, movimientos y profundidad de campo para las capas en 3D. */
import { Camera as CameraIcon, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { addCamera, applyCameraPreset, chosenCameras, setCameraOn, stillCameras } from '../commands'
import { SIDE } from '../media/sample'
import { CAMERA_PRESETS, MOVE_SECONDS, newCamera, type CameraPreset } from '../model/camera-presets'
import { cameraPose, cameraRuns, kindName } from '../model/cameras'
import { NO_CAMERA, placeSolid, STANDARD_LENS, type Camera } from '../model/solid3d'
import { useStore } from '../store'
import { ALL, Catalog, filterChoices, groupNames } from './Catalog'
import { ModuleHeader } from './ModuleHeader'
import { Tile } from './Tile'
import { FX_DRAG } from './Timeline'

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Las piezas de la escena de muestra: de lejos a cerca, para que se note la perspectiva y el enfoque. */
const SCENE = [
  { x: 0.5, y: 0.5, z: 5, size: 1.2, color: '#26407a' },
  { x: 0.2, y: 0.38, z: 2.6, size: 0.3, color: '#ff9d2e' },
  { x: 0.8, y: 0.62, z: 2, size: 0.3, color: '#ff2f8e' },
  { x: 0.5, y: 0.5, z: 0, size: 0.34, color: '#c6f432' },
  { x: 0.26, y: 0.74, z: -1, size: 0.26, color: '#2f6bff' },
  { x: 0.8, y: 0.3, z: -1.2, size: 0.22, color: '#8a5cff' },
]

const ease = (u: number) => u * u * (3 - 2 * u)

/** La cámara de la muestra: un movimiento, tal cual; lo demás, de la lente normal a la elegida. */
function sampleCamera(preset: CameraPreset, u: number): Camera {
  const made = newCamera('Muestra', MOVE_SECONDS, preset, 1)
  if (preset.moves) return cameraPose(made, u * MOVE_SECONDS, 1)
  const end = cameraPose(made, 0, 1)
  const k = ease(u)
  const mix = (a: number, b: number) => a + (b - a) * k
  return { ...NO_CAMERA, ...end, lens: mix(STANDARD_LENS, end.lens), aperture: mix(0, end.aperture), focus: mix(NO_CAMERA.focus, end.focus) }
}

/** La escena vista por esa cámara. */
function paintScene(g: CanvasRenderingContext2D, camera: Camera): void {
  g.fillStyle = '#16161a'
  g.fillRect(0, 0, SIDE, SIDE)
  g.save()
  g.beginPath()
  g.rect(0, 0, SIDE, SIDE)
  g.clip()
  const placed = SCENE.map((card) => ({ card, at: placeSolid({ z: card.z, rotX: 0, rotY: 0 }, [card.x, card.y], 1, camera) }))
  for (const { card, at } of placed.sort((a, b) => b.card.z - a.card.z)) {
    if (!at.visible) continue
    const half = card.size / 2
    const [m0, m1, , m3, m4, , m6, m7] = at.rotation
    g.filter = at.blur > 0.001 ? `blur(${(at.blur * SIDE * 1.1).toFixed(1)}px)` : 'none'
    g.fillStyle = card.color
    g.beginPath()
    ;[[-half, -half], [half, -half], [half, half], [-half, half]].forEach(([X, Y], i) => {
      const depth = 1 + (m6 * X + m7 * Y) / at.persp
      const [px, py] = [at.at[0] + (at.scale * (m0 * X + m1 * Y)) / depth, at.at[1] + (at.scale * (m3 * X + m4 * Y)) / depth]
      if (i) g.lineTo(px * SIDE, py * SIDE)
      else g.moveTo(px * SIDE, py * SIDE)
    })
    g.closePath()
    g.fill()
  }
  g.filter = 'none'
  g.restore()
}

/** Una cámara de cine vista desde arriba, mirando hacia `angle` (grados, 0 = hacia la derecha). */
function drawCamera(g: CanvasRenderingContext2D, x: number, y: number, angle: number): void {
  g.save()
  g.translate(x, y)
  g.rotate((angle * Math.PI) / 180)
  g.fillStyle = '#9fe3f5'
  g.beginPath()
  g.roundRect(-SIDE * 0.11, -SIDE * 0.07, SIDE * 0.15, SIDE * 0.14, 3)
  g.fill()
  g.beginPath()
  g.moveTo(SIDE * 0.05, -SIDE * 0.05)
  g.lineTo(SIDE * 0.17, -SIDE * 0.11)
  g.lineTo(SIDE * 0.17, SIDE * 0.11)
  g.lineTo(SIDE * 0.05, SIDE * 0.05)
  g.closePath()
  g.fill()
  g.restore()
}

/** Los tipos de cámara, vistos desde arriba: una gira; la otra se mueve y siempre mira al punto. */
function paintKind(g: CanvasRenderingContext2D, preset: CameraPreset, seconds: number): void {
  g.fillStyle = '#16161a'
  g.fillRect(0, 0, SIDE, SIDE)
  const wave = Math.sin(seconds * 2.2)
  const target = [SIDE * 0.72, SIDE * 0.5]
  g.fillStyle = '#c6f432'
  g.beginPath()
  g.arc(target[0], target[1], SIDE * 0.06, 0, Math.PI * 2)
  g.fill()
  if (preset.id === 'dos-nodos') {
    const y = SIDE * (0.5 + wave * 0.28)
    const x = SIDE * 0.24
    g.strokeStyle = 'rgb(198 244 50 / 0.7)'
    g.setLineDash([4, 4])
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(target[0], target[1])
    g.stroke()
    g.setLineDash([])
    drawCamera(g, x, y, (Math.atan2(target[1] - y, target[0] - x) * 180) / Math.PI)
  } else drawCamera(g, SIDE * 0.24, SIDE * 0.5, wave * 28)
}

function paint(g: CanvasRenderingContext2D, preset: CameraPreset, seconds: number): void {
  if (preset.group === 'Tipos') return paintKind(g, preset, seconds)
  // Dos segundos de movimiento y uno de pausa, una y otra vez.
  paintScene(g, sampleCamera(preset, Math.min(1, (seconds % 3) / 2)))
}

/** Las cámaras del proyecto, cada una con su interruptor. */
function CameraList() {
  const items = useStore((s) => s.items)
  const selection = useStore((s) => s.selection)
  const cameras = items.filter((i) => i.cam).sort((a, b) => b.lane - a.lane || a.at - b.at)
  const runs = cameraRuns(items)
  if (!cameras.length) return null
  return (
    <>
      <h3 className="panel-title">Cámaras del proyecto</h3>
      <ul className="camera-list">
        {cameras.map((cam) => {
          const on = !cam.hidden
          const state = !on ? 'apagada' : runs.has(cam.id) ? 'activa' : 'tapada por otra'
          return (
            <li key={cam.id} data-off={!on || undefined} data-chosen={selection.includes(cam.id) || undefined}>
              <button
                className="icon"
                aria-pressed={on}
                aria-label={`${on ? 'Apagar' : 'Encender'} ${cam.name ?? 'la cámara'}`}
                title={on ? 'Cámara encendida: clic para apagarla' : 'Cámara apagada: clic para encenderla'}
                onClick={() => setCameraOn(new Set([cam.id]), !on)}
              >
                {on ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
              <button className="link" onClick={() => useStore.setState({ selection: [cam.id] })} title={`${kindName(cam)}, pista ${cam.lane}`}>
                {cam.name ?? 'Cámara'}
              </button>
              <span className="camera-state" data-state={state === 'activa' ? 'on' : undefined}>
                {state}
              </span>
            </li>
          )
        })}
      </ul>
    </>
  )
}

export function CamerasPanel({ filter = '', onFilter }: { filter?: string; onFilter?: (value: string) => void }) {
  const hasVideo = useStore((s) => s.clips.length > 0)
  const [group, setGroup] = useState(ALL)
  // Para que el panel se ponga al día al elegir otra cámara.
  useStore((s) => s.selection)
  useStore((s) => s.items)
  const chosen = chosenCameras()
  const wanted = plain(filter.trim())
  const entries = CAMERA_PRESETS.filter((p) => !wanted || plain(`${p.name} ${p.group} ${p.hint}`).includes(wanted))
  const ids = new Set(chosen.map((c) => c.id))

  return (
    <>
      <ModuleHeader
        title="Cámaras"
        count={entries.length}
        search={filter}
        onSearch={(value) => onFilter?.(value)}
        searchPlaceholder={`Buscar entre ${CAMERA_PRESETS.length} cámaras`}
        filterOptions={filterChoices(groupNames(CAMERA_PRESETS))}
        filterValue={group}
        onFilter={setGroup}
        action={
          <button className="secondary" onClick={() => addCamera()} title={hasVideo ? 'Una cámara de un nodo con la lente estándar' : 'Se pone sobre el lienzo: no hace falta ningún video'}>
            <CameraIcon size={14} aria-hidden /> Añadir
          </button>
        }
      />
      <p className="note">
        {chosen.length
          ? `Clic en una ficha: se pone a ${chosen.length === 1 ? `«${chosen[0].name ?? 'la cámara elegida'}»` : `las ${chosen.length} cámaras elegidas`}.`
          : 'Clic en una ficha para crear una cámara, o arrástrala a un hueco libre de arriba del timeline.'}
      </p>
      {chosen.length > 0 && (
        <div className="fx-actions">
          <button className="secondary" onClick={() => setCameraOn(ids, chosen.some((c) => c.hidden))} title="Una cámara apagada se queda en el timeline pero no cuenta">
            {chosen.some((c) => c.hidden) ? 'Encender' : 'Apagar'}
          </button>
          <button className="secondary" onClick={() => stillCameras(ids)} title="Quita los movimientos y deja lo que tenga fijo">
            Dejar quieta
          </button>
        </div>
      )}
      <CameraList />
      <p className="note">
        <strong>Cuál manda:</strong> la cámara encendida de la pista más alta en cada momento (lleva una marca verde en el timeline). Solo mueve las capas con algo en 3D (profundidad o giro); sin ninguna encendida, se ven con la cámara de siempre.
      </p>
      <Catalog
        kind="camera"
        entries={entries}
        chosen={group}
        onChosen={setGroup}
        resetKey={filter}
        render={(preset) => (
          <Tile
            key={preset.id}
            name={preset.name}
            hint={preset.hint}
            fav={['camera', preset.id]}
            loop
            drag={[FX_DRAG.camera, preset.id]}
            onClick={() => applyCameraPreset(preset)}
            paint={(g, seconds) => paint(g, preset, seconds)}
          />
        )}
      />
      <p className="note">
        Los movimientos se pueden cambiar después: elige la cámara y abre «Propiedades» en el inspector (cada valor con sus claves y curvas). Se suman si tocan propiedades distintas; si no, el nuevo sustituye al anterior.
      </p>
    </>
  )
}
