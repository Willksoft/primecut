/**
 * «Instalar plugins»: las formas de sumar un plugin que te pasan, explicadas paso a paso y con su botón: elegir el
 * .pcp (o hacer doble clic en él), arrastrarlo al módulo, copiarlo en la carpeta «Plugins» o pegar su texto. Y cómo
 * compartir el tuyo.
 */
import { useRef, useState } from 'react'
import { ArrowLeft, FileDown, FolderOpen, Upload } from '../icons'
import { EXAMPLE_PLUGIN, exportPlugin, installFiles, installText, openPluginFolder, pluginFolderPath, reportInstalled, type Installed } from '../plugin-files'
import { hosted } from '../platform'
import { notify } from '../store'

export function PluginInstall({ onBack, onOpen }: { onBack: () => void; onOpen: (id: string) => void }) {
  const picker = useRef<HTMLInputElement>(null)
  const [pasted, setPasted] = useState('')
  const [last, setLast] = useState<Installed | null>(null)
  const done = (result: Installed) => {
    reportInstalled(result)
    setLast(result)
  }
  const folder = pluginFolderPath()
  return (
    <div className="plugin-detail plugin-install">
      <div className="plugin-head">
        <button className="plugin-back" onClick={onBack} aria-label="Volver a los plugins" title="Volver">
          <ArrowLeft size={16} />
        </button>
        <div className="plugin-title">
          <h3>Instalar plugins</h3>
          <span>Los que te pasen o descargues</span>
        </div>
      </div>
      <p className="plugin-about">
        Un plugin es un archivo <code>.pcp</code> (Prime Cut Plugin): con doble clic se abre Prime Cut Pro y pregunta si instalarlo. Al instalarlo se revisa (solo entra lo que funciona) y sale el primero de la lista. No ejecuta código: solo combina lo que ya trae la aplicación. Los <code>.json</code> de antes también valen.
      </p>

      <ol className="plugin-steps">
        <li>
          <h4>Elige el archivo</h4>
          <p>Pulsa el botón y busca el .pcp que te pasaron. Puedes elegir varios a la vez.</p>
          <button onClick={() => picker.current?.click()}>
            <Upload size={14} /> Elegir .pcp
          </button>
          <input
            ref={picker}
            type="file"
            accept=".pcp,.json,application/json"
            multiple
            hidden
            onChange={(e) => {
              const files = Array.from(e.target.files ?? [])
              e.target.value = ''
              if (files.length) void installFiles(files).then(done)
            }}
          />
        </li>
        <li>
          <h4>O arrástralo</h4>
          <p>Suelta el .pcp en cualquier parte del módulo «Plugins», también desde el Explorador o el navegador.</p>
        </li>
        <li>
          <h4>O cópialo en la carpeta Plugins</h4>
          {hosted ? (
            <>
              <p>
                Lo que copies ahí se instala solo la próxima vez que abras este módulo. Para actualizar un plugin, copia
                el nuevo encima.
              </p>
              {folder && <code className="plugin-path">{folder}</code>}
              <button onClick={() => openPluginFolder()}>
                <FolderOpen size={14} /> Abrir carpeta
              </button>
            </>
          ) : (
            <p>En la aplicación de escritorio: Documentos → Prime Cut Pro → Plugins. Se instala solo al abrir el módulo.</p>
          )}
        </li>
        <li>
          <h4>O pega su texto</h4>
          <p>Si te lo mandaron por chat o correo, copia el texto entero (de la primera {'{'} a la última {'}'}) y pégalo aquí.</p>
          <textarea className="plugin-input plugin-code" rows={4} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder='{ "nombre": "Mi plugin", "ajustes": [ … ], "acciones": [ … ] }' spellCheck={false} />
          <button
            className="primary"
            disabled={!pasted.trim()}
            onClick={() => {
              const result = installText(pasted)
              done(result)
              if (result.plugins.length) setPasted('')
            }}
          >
            Instalar
          </button>
        </li>
      </ol>

      {last && last.plugins.length > 0 && (
        <div className="plugin-installed">
          <h4>Recién instalados</h4>
          {last.plugins.map((p) => (
            <button key={p.id} onClick={() => onOpen(p.id)}>
              {p.nombre}
            </button>
          ))}
        </div>
      )}
      {last && last.rejected.length > 0 && (
        <ul className="plugin-problems">
          {last.rejected.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}

      <div className="plugin-share">
        <h4>Compartir el tuyo</h4>
        <p>
          Abre tu plugin y pulsa <FileDown size={13} aria-label="Exportar" /> «Exportar»: lo guarda como .pcp. Quien lo reciba
          lo instala con doble clic o con cualquiera de estas formas. Ponle autor y versión en «Editar»: al pasar una
          versión nueva, quien lo tenga verá que es una actualización. Las IA (en «Agentes», por MCP o la consola) también los crean e
          instalan.
        </p>
        <button
          onClick={() =>
            void exportPlugin(EXAMPLE_PLUGIN).then(
              (name) => name && notify(`Guardado ${name}: ahora haz doble clic en él, o instálalo con «Elegir .pcp» o arrastrándolo aquí.`, { kind: 'success' }),
              (error: unknown) => notify(`No se pudo guardar el ejemplo: ${error instanceof Error ? error.message : String(error)}`, { kind: 'error' }),
            )
          }
        >
          <FileDown size={14} /> Bajar un ejemplo para probar
        </button>
      </div>
    </div>
  )
}
