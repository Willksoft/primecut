/** Narración: un texto se convierte en voz con las voces de Windows, sin internet. */
import { useEffect, useState } from 'react'
import { platform } from '../platform'
import { narrate, useStore } from '../store'
import { Sheet } from './Sheet'
import { Slider } from './Slider'

export function SpeakDialog() {
  const [voices, setVoices] = useState<{ name: string; language: string }[] | null>(null)
  const [voice, setVoice] = useState(localStorage.getItem('voice') ?? '')
  const [text, setText] = useState(localStorage.getItem('narration') ?? '')
  const [rate, setRate] = useState(0)

  useEffect(() => {
    void platform.voices().then((list) => {
      setVoices(list)
      setVoice((chosen) => (list.some((v) => v.name === chosen) ? chosen : ((list.find((v) => v.language.startsWith('es')) ?? list[0])?.name ?? '')))
    })
  }, [])

  return (
    <Sheet
      title="Narrar un texto"
      action="Crear la voz"
      disabled={!voice || !text.trim()}
      onSubmit={() => {
        localStorage.setItem('voice', voice)
        localStorage.setItem('narration', text)
        useStore.setState({ dialog: null })
        void narrate(text, voice, rate)
      }}
    >
      <textarea rows={7} maxLength={4000} value={text} placeholder="Escribe lo que quieres que diga" aria-label="Texto a narrar" onChange={(e) => setText(e.target.value)} />
      <div className="fields">
        <label htmlFor="voice">Voz</label>
        <div>
          <select id="voice" value={voice} onChange={(e) => setVoice(e.target.value)}>
            {voices?.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name} ({v.language})
              </option>
            ))}
          </select>
        </div>
        <label htmlFor="rate">Velocidad</label>
        <div className="value">
          <Slider id="rate" min={-5} max={5} step={1} value={rate} onChange={(e) => setRate(Number(e.target.value))} />
          <span>{rate > 0 ? `+${rate}` : rate}</span>
        </div>
      </div>
      <p className="note">
        {voices && !voices.length
          ? 'Windows no tiene voces instaladas. Se añaden en Configuración → Hora e idioma → Voz.'
          : 'Son las voces que trae Windows: suenan más sintéticas que una persona. El audio se coloca en el cursor.'}
      </p>
    </Sheet>
  )
}
