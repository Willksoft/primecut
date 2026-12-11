import type { Idioma } from '../i18n'

/**
 * Política de firma de código que exige SignPath Foundation (signpath.org/terms) en la portada y en la página de descarga.
 * Pasa `APROBADA` a `true` cuando SignPath apruebe la solicitud y haya instaladores firmados: cambia el estado que se muestra.
 */
export const APROBADA = false

export const PERSONA = { nombre: 'Manuel Cabrera', enlace: 'https://github.com/Willksoft' }

export const firma = {
  es: {
    titulo: 'Política de firma de código',
    enIngles: 'Code signing policy',
    estadoPendiente:
      'Hemos pedido a SignPath Foundation la firma gratuita de los instaladores de Windows. Hasta que la aprueben, el instalador no va firmado y Windows puede mostrar el aviso de SmartScreen: pulsa «Más información» y «Ejecutar de todos modos».',
    estadoActivo: 'Los instaladores de Windows van firmados.',
    quien: 'Quién firma',
    autores: 'Autores, revisores y aprobadores',
    privacidad: 'Política de privacidad',
    privacidadTexto: 'Cómo trata Prime Cut Pro tus datos',
  },
  en: {
    titulo: 'Code signing policy',
    enIngles: 'Code signing policy',
    estadoPendiente:
      'We have applied to SignPath Foundation for free code signing of the Windows installers. Until it is approved, the installer is not signed and Windows may show the SmartScreen warning: click “More info” and “Run anyway”.',
    estadoActivo: 'The Windows installers are signed.',
    quien: 'Who signs',
    autores: 'Authors, reviewers and approvers',
    privacidad: 'Privacy policy',
    privacidadTexto: 'How Prime Cut Pro handles your data',
  },
} satisfies Record<Idioma, Record<string, string>>
