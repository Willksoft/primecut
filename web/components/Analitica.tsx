import Script from 'next/script'

/** La propiedad primecutpro.app de Google Analytics (cuenta Willksoft). */
const MEDICION = 'G-KRJX7BP9JT'

/** Donde la ley pide permiso antes de usar cookies (Espacio Económico Europeo, Reino Unido y Suiza) no se guarda ninguna. */
const CON_PERMISO = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' ')

const SIN_ANUNCIOS = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }

/** Solo cuenta en el dominio de verdad: ni en las copias de la web ni al probarla en el equipo. */
const CODIGO = `if (location.hostname === 'primecutpro.app') {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag('consent', 'default', ${JSON.stringify({ ...SIN_ANUNCIOS, analytics_storage: 'denied', region: CON_PERMISO })});
  gtag('consent', 'default', ${JSON.stringify({ ...SIN_ANUNCIOS, analytics_storage: 'granted' })});
  gtag('js', new Date());
  gtag('config', '${MEDICION}', { allow_google_signals: false, allow_ad_personalization_signals: false });
  var gestos = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart'];
  var cargar = function () {
    clearTimeout(espera);
    gestos.forEach(function (g) { removeEventListener(g, cargar); });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=${MEDICION}';
    document.head.appendChild(s);
  };
  var espera = setTimeout(cargar, 6000);
  gestos.forEach(function (g) { addEventListener(g, cargar, { passive: true }); });
}`

/** Google Analytics: qué páginas se ven y desde dónde se llega. Llega con el primer gesto o a los seis segundos, para no frenar la página. */
export function Analitica() {
  return (
    <Script id="analitica" strategy="lazyOnload">
      {CODIGO}
    </Script>
  )
}
