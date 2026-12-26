import { Briefcase, Copy, Download, Ellipsis, FileText, FolderOpen, Pencil, Play, Plus, Settings, Trash2, Users } from '../icons'
import { useRef, useState } from 'react'
import { commands } from '../commands'
import { abrirTableros } from '../espacios'
import { nombreDe } from '../model/nube'
import { atrasadas } from '../model/tablero'
import { useNube } from '../nube'
import { useCompartido } from '../compartido'
import { hosted, served, type ProjectSummary } from '../platform'
import { duplicateProject, openStored, useStore } from '../store'
import { pickInterchange } from '../interchangeFiles'
import { meterVideo } from '../videos'
import { clock } from './format'
import { Logo, Marca } from './Logo'
import { MenuButton, type MenuItem } from './ModuleHeader'
import { ProjectGallery } from './ProjectGallery'
import { locale } from '../i18n/lang'
import { useMascotaActiva } from '../mascota'
import { Personaje } from './Personaje'

const dates = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

type Order = 'modified' | 'name'

function BotonEspacios() {
  const tableros = useNube((s) => s.tableros)
  const hoy = new Date()
  const dia = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`
  const tarde = Object.values(tableros).reduce((n, { doc }) => n + (doc.clase === 'tablero' ? atrasadas(doc, dia) : 0), 0)
  return (
    <button className="pill" onClick={() => void abrirTableros()} title="Ordena tus videos en proyectos y carpetas, y compártelos">
      <Briefcase size={15} /> Espacios
      {tarde > 0 && <b className="pill-aviso" aria-label={tarde === 1 ? '1 atrasado' : `${tarde} atrasados`} title={tarde === 1 ? '1 atrasado' : `${tarde} atrasados`}>{tarde}</b>}
    </button>
  )
}

/** Portada: el último proyecto para seguir, o la presentación si aún no hay ninguno. */
function Hero({ latest, onTemplates, onHelp }: { latest: ProjectSummary | undefined; onTemplates: () => void; onHelp: () => void }) {
  const mascota = useMascotaActiva()
  return (
    <section className="hero">
      {latest?.thumbnail ? (
        <>
          {/* De fondo, desenfocada; al lado, entera y sin estirar: así se ve nítida sea cual sea su forma. */}
          <img className="hero-blur" src={latest.thumbnail} alt="" aria-hidden />
          <img className="hero-sharp" src={latest.thumbnail} alt="" />
        </>
      ) : (
        <div className="hero-art" aria-hidden />
      )}
      {mascota && (
        <span className="hero-mascota">
          <Personaje lado={latest ? 44 : 60} juega entra="contento" />
        </span>
      )}
      <div className="hero-text">
        {latest ? (
          <>
            <h2>{latest.name}</h2>
            <p>
              Editado el {dates.format(latest.modified)}
              {latest.duration > 0 ? ` · ${clock(latest.duration)}` : ''}
            </p>
            <button className="hero-button" onClick={() => void openStored(latest.id)}>
              <Play size={14} fill="currentColor" /> Seguir editando
            </button>
          </>
        ) : (
          <>
            <h2>Dale vida a tus ideas</h2>
            <p>Anuncios, intros y texto animado con piezas ya hechas. Todo en tu equipo.</p>
            {/* Quien llega por primera vez elige por dónde empezar, en vez de un solo botón. */}
            <div className="hero-choices" role="group" aria-label="Por dónde empezar">
              <button className="hero-button" onClick={onTemplates} title="Un anuncio, una intro o un reel ya hechos: cambias los textos, los colores y el logo">
                Usar una plantilla
              </button>
              <button className="hero-button hero-button-ghost" onClick={commands.newProject} title="Empieza desde cero: arrastra tus grabaciones o añade piezas animadas">
                Video en blanco
              </button>
              <button className="hero-button hero-button-ghost" onClick={onHelp} title="La ayuda de la aplicación, paso a paso">
                Ver cómo se usa
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  )
}

function Card({ project }: { project: ProjectSummary }) {
  const compartido = useCompartido((s) => project.id in s.vinculos)
  const tableros = useNube((s) => s.tableros)
  const opciones: MenuItem[] = [
    { id: 'abrir', label: 'Abrir', icon: <Play size={15} />, run: () => void openStored(project.id) },
    { id: 'nombre', label: 'Cambiar nombre', icon: <Pencil size={15} />, run: () => commands.renameProject(project.id) },
    { id: 'duplicar', label: 'Duplicar', icon: <Copy size={15} />, run: () => void duplicateProject(project.id) },
    { id: 'borrar', label: 'Borrar', icon: <Trash2 size={15} />, run: () => commands.deleteProject(project.id, project.name) },
    ...Object.values(tableros)
      .filter((t) => t.doc.clase === 'tablero' && (!t.enlace || t.enlace.edita))
      .map((t): MenuItem => ({ id: t.doc.id, label: nombreDe(t.doc), group: 'Añadir al proyecto', icon: <FileText size={15} />, run: () => meterVideo(t.doc.id, project) })),
  ]
  return (
    <li className="project">
      <button className="project-open" onClick={() => void openStored(project.id)} aria-label={`Abrir ${project.name}`}>
        {project.thumbnail ? <img src={project.thumbnail} alt="" loading="lazy" /> : <Logo size={44} ficha />}
        {project.duration > 0 && <b>{clock(project.duration)}</b>}
      </button>
      <div className="project-info">
        <div>
          <strong title={project.name}>{project.name}</strong>
          <span>
            {dates.format(project.modified)}
            {compartido && <Users size={13} aria-label="Compartido" />}
          </span>
        </div>
        <MenuButton compact label={`Opciones de ${project.name}`} title="Opciones" icon={<Ellipsis size={17} />} items={opciones} />
      </div>
    </li>
  )
}

export function Home({ onSettings, onHelp }: { onSettings: () => void; onHelp: () => void }) {
  const projects = useStore((s) => s.projects)
  const [order, setOrder] = useState<Order>('modified')
  const templates = useRef<HTMLDivElement>(null)

  const latest = [...projects].sort((a, b) => b.modified - a.modified)[0]
  const sorted = [...projects].sort((a, b) =>
    order === 'name' ? a.name.localeCompare(b.name, 'es') : b.modified - a.modified,
  )

  return (
    <div className="home">
      <header className="home-bar">
        <h1>
          <Marca /> <span className="slogan">Dale vida a tus ideas</span>
        </h1>
        <div className="home-actions">
          {(hosted || import.meta.env.DEV) && !served && <BotonEspacios />}
          <button className="pill" onClick={commands.openProject} title="Abrir un archivo .primecut (Ctrl+Mayús+O)">
            <FolderOpen size={15} /> Abrir archivo
          </button>
          <button className="pill" onClick={pickInterchange} title="Traer un montaje de Premiere, DaVinci o Final Cut (.xml o .edl)">
            <Download size={15} /> Traer montaje
          </button>
          <button className="pill" onClick={onSettings} title="Configuración y ayuda">
            <Settings size={15} /> Configuración
          </button>
        </div>
      </header>

      <div className="home-top">
        <Hero latest={latest} onTemplates={() => templates.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} onHelp={onHelp} />
        <button className="new-project" onClick={commands.newProject} title="Video nuevo (Ctrl+N)">
          <Plus size={18} /> Video nuevo
        </button>
      </div>

      <div className="home-list">
        <div className="home-sort" ref={templates}>
          <h2>Plantillas listas para usar</h2>
        </div>
        <ProjectGallery />
        {projects.length > 0 && (
          <>
            <div className="home-sort">
              <h2>Tus videos</h2>
              <select value={order} onChange={(e) => setOrder(e.target.value as Order)} aria-label="Ordenar videos">
                <option value="modified">Última modificación</option>
                <option value="name">Nombre</option>
              </select>
            </div>
            <ul className="projects">
              {sorted.map((project) => (
                <Card key={project.id} project={project} />
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
