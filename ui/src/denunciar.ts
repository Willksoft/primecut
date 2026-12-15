/**
 * «Denunciar contenido»: la Microsoft Store pide que quien usa una IA que crea contenido pueda avisar de lo inapropiado
 * (política 11.16). Solo abre la página de soporte en el navegador; la aplicación no manda nada por su cuenta.
 */
import { language } from './i18n/lang'
import { platform } from './platform'
import { notify } from './store'

export const DENUNCIAR_IA = language === 'es' ? 'https://primecutpro.app/soporte#denunciar-ia' : 'https://primecutpro.app/en/support#denunciar-ia'

export function denunciarIA(): void {
  platform.openUpdate(DENUNCIAR_IA).catch((e: unknown) => notify(e instanceof Error ? e.message : String(e), { kind: 'error' }))
}
