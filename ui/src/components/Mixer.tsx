/** El mezclador: una fila por pista con silenciar, solo, volumen y balance. Cuelga de un botón de la barra del timeline. */
import { SlidersHorizontal, Volume2, VolumeX } from "../icons";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { namedTrack, type Item, type Tracks } from "../model/connected";
import { mixTrack, toggleTrack, useStore } from "../store";
import { Slider } from "./Slider";

/** Las pistas que enseña el mezclador, de arriba abajo: la principal, las que tienen algo y las que ya tienen ajustes. */
export function mixerLanes(items: Item[], tracks: Tracks): number[] {
  const lanes = new Set<number>([
    0,
    ...items.map((i) => i.lane),
    ...Object.keys(tracks).map(Number),
  ]);
  return [...lanes].sort((a, b) => b - a);
}

const balanceText = (pan: number) =>
  pan === 0
    ? "Centro"
    : `${pan < 0 ? "Izq." : "Der."} ${Math.abs(Math.round(pan * 100))} %`;

function Row({ lane, tracks }: { lane: number; tracks: Tracks }) {
  const name = namedTrack(tracks, lane);
  const { muted, solo, volume = 1, pan = 0 } = tracks[lane] ?? {};
  return (
    <div className="mixer-row" role="group" aria-label={name}>
      <span className="mixer-name" title={name}>
        {name}
      </span>
      <button
        className="mixer-flag"
        aria-pressed={Boolean(muted)}
        aria-label={`Silenciar ${name}`}
        title={muted ? `Activar el sonido de ${name}` : `Silenciar ${name}`}
        onClick={() => toggleTrack(lane, "muted")}
      >
        {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
      </button>
      <button
        className="mixer-flag"
        aria-pressed={Boolean(solo)}
        aria-label={`Solo de ${name}`}
        title={solo ? `Quitar el solo de ${name}` : `Oír solo ${name}`}
        onClick={() => toggleTrack(lane, "solo")}
      >
        S
      </button>
      <Slider
        min={0}
        max={200}
        step={1}
        value={Math.round(volume * 100)}
        aria-label={`Volumen de ${name}`}
        aria-valuetext={`${Math.round(volume * 100)} %`}
        onChange={(e) =>
          mixTrack(lane, { volume: Number(e.target.value) / 100 })
        }
        onDoubleClick={() => mixTrack(lane, { volume: 1 })}
      />
      <output className="mixer-value">{Math.round(volume * 100)} %</output>
      <Slider
        min={-100}
        max={100}
        step={1}
        value={Math.round(pan * 100)}
        aria-label={`Balance de ${name}`}
        aria-valuetext={balanceText(pan)}
        onChange={(e) => mixTrack(lane, { pan: Number(e.target.value) / 100 })}
        onDoubleClick={() => mixTrack(lane, { pan: 0 })}
      />
      <output className="mixer-value">{balanceText(pan)}</output>
    </div>
  );
}

export function Mixer({ disabled }: { disabled: boolean }) {
  // Dónde cuelga el panel (encima del botón). La barra recorta lo que se sale, así que el panel va en el <body>.
  const [place, setPlace] = useState<{ left: number; bottom: number } | null>(
    null,
  );
  const open = place !== null;
  const box = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const items = useStore((s) => s.items);
  const tracks = useStore((s) => s.tracks);
  const setOpen = (on: boolean) => {
    if (!on) return setPlace(null);
    const at = box.current!.getBoundingClientRect();
    setPlace({
      left: Math.max(8, Math.min(at.left, window.innerWidth - 568)),
      bottom: window.innerHeight - at.top + 6,
    });
  };

  // Un clic fuera o Escape lo cierra.
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!box.current!.contains(target) && !panel.current?.contains(target))
        setPlace(null);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setPlace(null);
    window.addEventListener("pointerdown", out);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointerdown", out);
      window.removeEventListener("keydown", key);
    };
  }, [open]);

  const lanes = mixerLanes(items, tracks);
  return (
    <span className="mixer" ref={box}>
      <button
        className="tool"
        disabled={disabled}
        data-tip="Mezclador: volumen, balance y solo de cada pista"
        aria-label="Mezclador de audio"
        aria-expanded={open}
        aria-pressed={Object.values(tracks).some(
          (t) => t.solo || t.volume !== undefined || t.pan !== undefined,
        )}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen(!open)}
      >
        <SlidersHorizontal size={15} />
      </button>
      {place &&
        createPortal(
          <div
            className="mixer-panel"
            role="dialog"
            aria-label="Mezclador de audio"
            ref={panel}
            style={place}
          >
            <header>
              <strong>Mezclador</strong>
              <small>Doble clic en un deslizador lo devuelve a su sitio.</small>
            </header>
            <div className="mixer-head" aria-hidden>
              <span />
              <span />
              <span />
              <span>Volumen</span>
              <span />
              <span>Balance</span>
              <span />
            </div>
            {lanes.map((lane) => (
              <Row key={lane} lane={lane} tracks={tracks} />
            ))}
          </div>,
          document.body,
        )}
    </span>
  );
}
