import React, { useId } from 'react';

/**
 * BidonStarLifeSvg
 *
 * Componente SVG de alta fidelidad que reproduce con máxima precisión visual
 * el bidón retornable de 20 Litros de StarLife S.A.C.:
 * - Tapa azul profundo precintada inviolable con collar de seguridad.
 * - Hombro abovedado (domed top) con iluminación cristalina de agua pura.
 * - 2 nervaduras / anillos circunferenciales de refuerzo en la sección superior.
 * - Etiqueta central StarLife con degradado azul eléctrico/cian, logotipo 'starlife'
 *   con gota sobre la 'i', pastilla 'AGUA DE MESA' e indicador '20 L'.
 * - 1 nervadura de refuerzo ancha en la sección inferior.
 * - Base biselada y reforzada para 20 kg con pedestal anti-vacío.
 * - Estética de policarbonato translúcido con reflejos de iluminación de estudio.
 *
 * @param {Object} props
 * @param {string} [props.className='w-32 h-auto'] - Clases Tailwind para tamaño y posición.
 * @param {number} [props.cantidad] - Cantidad opcional para mostrar un badge numérico (ej. x5).
 * @param {boolean} [props.showBadge=false] - Muestra una etiqueta de "20 LITROS".
 * @param {boolean} [props.glow=false] - Añade un resplandor ambiental cian posterior.
 * @param {boolean} [props.interactive=false] - Añade efectos de elevación al hover.
 */
export function BidonStarLifeSvg({
  className = 'w-32 h-auto',
  cantidad,
  showBadge = false,
  glow = false,
  interactive = false,
  ...props
}) {
  const rawId = useId();
  // Sanitizar el ID generado por React para compatibilidad total con referencias url(#...) en SVG
  const uid = rawId.replace(/[^a-zA-Z0-9-_]/g, '_');

  const interactiveClasses = interactive
    ? 'transition-all duration-300 ease-out hover:-translate-y-1.5 hover:drop-shadow-[0_12px_24px_rgba(2,132,199,0.35)] cursor-pointer active:scale-95'
    : '';

  return (
    <svg
      viewBox="0 0 320 460"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${interactiveClasses} ${className}`}
      aria-label="Bidón de Agua Purificada StarLife 20 Litros"
      role="img"
      {...props}
    >
      <defs>
        {/* Filtro de sombra suave para etiquetas y badges */}
        <filter id={`${uid}-drop-shadow`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#075985" floodOpacity="0.3" />
        </filter>

        {/* Filtro de sombra profunda para el piso */}
        <filter id={`${uid}-floor-shadow`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" />
        </filter>

        {/* Resplandor ambiental posterior (Glow) */}
        <radialGradient id={`${uid}-ambient-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#0284C7" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
        </radialGradient>

        {/* Degradado para el cuerpo de policarbonato y agua cristalina */}
        <linearGradient id={`${uid}-body-water`} x1="72" y1="240" x2="248" y2="240" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0284C7" stopOpacity="0.82" />
          <stop offset="6%" stopColor="#0369A1" stopOpacity="0.65" />
          <stop offset="18%" stopColor="#38BDF8" stopOpacity="0.45" />
          <stop offset="38%" stopColor="#E0F2FE" stopOpacity="0.32" />
          <stop offset="52%" stopColor="#BAE6FD" stopOpacity="0.28" />
          <stop offset="72%" stopColor="#38BDF8" stopOpacity="0.42" />
          <stop offset="92%" stopColor="#0369A1" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#0284C7" stopOpacity="0.85" />
        </linearGradient>

        {/* Degradado para las nervaduras circunferenciales */}
        <linearGradient id={`${uid}-rib-gradient`} x1="72" y1="0" x2="248" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0369A1" stopOpacity="0.75" />
          <stop offset="25%" stopColor="#38BDF8" stopOpacity="0.5" />
          <stop offset="50%" stopColor="#BAE6FD" stopOpacity="0.4" />
          <stop offset="75%" stopColor="#38BDF8" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#0369A1" stopOpacity="0.75" />
        </linearGradient>

        {/* Degradado envolvente de la etiqueta StarLife */}
        <linearGradient id={`${uid}-label-cylindrical`} x1="72" y1="267" x2="248" y2="267" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0369A1" />
          <stop offset="14%" stopColor="#0284C7" />
          <stop offset="48%" stopColor="#0284C7" />
          <stop offset="62%" stopColor="#0EA5E9" />
          <stop offset="82%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>

        {/* Reflejo brillante vertical sobre la etiqueta */}
        <linearGradient id={`${uid}-label-sheen`} x1="88" y1="0" x2="114" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        {/* Tapa azul profundo (Cobalt / Sapphire Blue) */}
        <linearGradient id={`${uid}-cap-blue`} x1="141" y1="45" x2="179" y2="45" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E3A8A" />
          <stop offset="18%" stopColor="#1D4ED8" />
          <stop offset="50%" stopColor="#2563EB" />
          <stop offset="78%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>

        {/* Precinto de seguridad de la tapa */}
        <linearGradient id={`${uid}-seal-collar`} x1="139" y1="54" x2="181" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E40AF" />
          <stop offset="20%" stopColor="#0284C7" />
          <stop offset="55%" stopColor="#38BDF8" />
          <stop offset="80%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#1E40AF" />
        </linearGradient>

        {/* Cuello translúcido de policarbonato */}
        <linearGradient id={`${uid}-neck-poly`} x1="141" y1="63" x2="179" y2="63" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0284C7" stopOpacity="0.8" />
          <stop offset="35%" stopColor="#BAE6FD" stopOpacity="0.6" />
          <stop offset="65%" stopColor="#E0F2FE" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#0284C7" stopOpacity="0.8" />
        </linearGradient>

        {/* Franja vertical de reflejo de estudio (Softbox specular streak) */}
        <linearGradient id={`${uid}-specular-left`} x1="84" y1="0" x2="108" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="70%" stopColor="#BAE6FD" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        {/* Sombra de texto nítida para la marca StarLife */}
        <filter id={`${uid}-text-shadow`} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" floodColor="#075985" floodOpacity="0.4" />
        </filter>

        {/* Clip path para la etiqueta cilíndrica */}
        <clipPath id={`${uid}-label-clip`}>
          <path d="M 72 212 Q 160 220 248 212 L 248 322 Q 160 330 72 322 Z" />
        </clipPath>
      </defs>

      {/* ============================================================ */}
      {/* 1. RESPLANDOR AMBIENTAL (OPCIONAL / GLOW PROP)               */}
      {/* ============================================================ */}
      {glow && (
        <ellipse
          cx="160"
          cy="240"
          rx="138"
          ry="170"
          fill={`url(#${uid}-ambient-glow)`}
          aria-hidden="true"
        />
      )}

      {/* ============================================================ */}
      {/* 2. SOMBRA DE CONTACTO EN PISO Y REFRACCIÓN                   */}
      {/* ============================================================ */}
      <g opacity="0.85">
        {/* Puddle de refracción cian */}
        <ellipse cx="160" cy="427" rx="84" ry="12" fill="#38BDF8" fillOpacity="0.22" filter={`url(#${uid}-floor-shadow)`} />
        {/* Contacto directo en el suelo */}
        <ellipse cx="160" cy="428" rx="76" ry="9" fill="#0369A1" fillOpacity="0.35" filter={`url(#${uid}-floor-shadow)`} />
        <ellipse cx="160" cy="428.5" rx="52" ry="5.5" fill="#0F172A" fillOpacity="0.3" />
      </g>

      {/* ============================================================ */}
      {/* 3. CUERPO PRINCIPAL DEL BIDÓN (POLICARBONATO 20L)            */}
      {/* ============================================================ */}
      {/* Silueta completa del envase: hombro curvo, cilindro y base biselada */}
      <path
        d="M 141 68
           C 116 72, 72 95, 72 135
           L 72 398
           C 72 407, 80 414, 88 414
           Q 160 422, 232 414
           C 240 414, 248 407, 248 398
           L 248 135
           C 248 95, 204 72, 179 68
           Z"
        fill={`url(#${uid}-body-water)`}
        stroke="#0284C7"
        strokeWidth="1.5"
        strokeOpacity="0.6"
      />

      {/* Borde interno derecho con refracción azul */}
      <path
        d="M 248 135 L 248 398 C 248 405 242 411 235 413"
        fill="none"
        stroke="#0369A1"
        strokeWidth="2"
        strokeOpacity="0.5"
      />

      {/* Nivel de agua y menisco interior en el hombro */}
      <path
        d="M 116 80 Q 160 87 204 80"
        fill="none"
        stroke="#BAE6FD"
        strokeWidth="1.8"
        strokeOpacity="0.7"
        strokeLinecap="round"
      />
      <path
        d="M 124 76 Q 160 81 196 76"
        fill="none"
        stroke="#E0F2FE"
        strokeWidth="1"
        strokeOpacity="0.45"
      />

      {/* Micro-burbujas de agua purificada (frescura y pureza viva) */}
      <g opacity="0.65">
        <circle cx="118" cy="148" r="2.2" fill="#E0F2FE" fillOpacity="0.7" stroke="#38BDF8" strokeWidth="0.6" />
        <circle cx="198" cy="168" r="1.6" fill="#E0F2FE" fillOpacity="0.6" stroke="#38BDF8" strokeWidth="0.5" />
        <circle cx="132" cy="334" r="2.2" fill="#E0F2FE" fillOpacity="0.7" stroke="#38BDF8" strokeWidth="0.6" />
        <circle cx="184" cy="368" r="2.6" fill="#E0F2FE" fillOpacity="0.8" stroke="#38BDF8" strokeWidth="0.6" />
        <circle cx="212" cy="386" r="1.5" fill="#E0F2FE" fillOpacity="0.5" stroke="#38BDF8" strokeWidth="0.5" />
      </g>

      {/* ============================================================ */}
      {/* 4. DOS NERVADURAS SUPERIORES (HORIZONTAL REINFORCEMENT RIBS) */}
      {/* ============================================================ */}
      {/* Rib 1 Superior (Y: 154 - 166) */}
      <g>
        <path
          d="M 72 154 Q 160 162 248 154 L 248 166 Q 160 174 72 166 Z"
          fill={`url(#${uid}-rib-gradient)`}
          opacity="0.55"
        />
        {/* Ranura oscura superior */}
        <path
          d="M 72 154 Q 160 162 248 154"
          fill="none"
          stroke="#075985"
          strokeWidth="2.2"
          strokeOpacity="0.6"
          strokeLinecap="round"
        />
        {/* Brillo especular inferior del labio */}
        <path
          d="M 72 166 Q 160 174 248 166"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeOpacity="0.75"
          strokeLinecap="round"
        />
      </g>

      {/* Rib 2 Superior (Y: 182 - 194) */}
      <g>
        <path
          d="M 72 182 Q 160 190 248 182 L 248 194 Q 160 202 72 194 Z"
          fill={`url(#${uid}-rib-gradient)`}
          opacity="0.55"
        />
        {/* Ranura oscura superior */}
        <path
          d="M 72 182 Q 160 190 248 182"
          fill="none"
          stroke="#075985"
          strokeWidth="2.2"
          strokeOpacity="0.6"
          strokeLinecap="round"
        />
        {/* Brillo especular inferior del labio */}
        <path
          d="M 72 194 Q 160 202 248 194"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeOpacity="0.75"
          strokeLinecap="round"
        />
      </g>

      {/* ============================================================ */}
      {/* 5. ETIQUETA CENTRAL STARLIFE (BRAND LABEL AREA)              */}
      {/* ============================================================ */}
      <g>
        {/* Fondo cilíndrico de la etiqueta con degradado cian envolvente */}
        <path
          d="M 72 212 Q 160 220 248 212 L 248 322 Q 160 330 72 322 Z"
          fill={`url(#${uid}-label-cylindrical)`}
          stroke="#0284C7"
          strokeWidth="1"
        />

        {/* Contenido decorativo recortado a los límites de la etiqueta */}
        <g clipPath={`url(#${uid}-label-clip)`}>
          {/* Ondas vectoriales de agua pura de fondo */}
          <path
            d="M 72 276 Q 115 266 160 280 T 248 272 L 248 324 Q 160 332 72 324 Z"
            fill="#38BDF8"
            fillOpacity="0.25"
          />
          <path
            d="M 72 290 Q 120 280 170 294 T 248 286 L 248 324 Q 160 332 72 324 Z"
            fill="#BAE6FD"
            fillOpacity="0.18"
          />

          {/* Pastilla superior: 'AGUA DE MESA' */}
          <g transform="translate(160, 233)">
            <rect
              x="-54"
              y="-9"
              width="108"
              height="18"
              rx="9"
              fill="#0369A1"
              fillOpacity="0.85"
              stroke="#BAE6FD"
              strokeWidth="0.8"
            />
            <text
              x="0"
              y="3.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="8.5"
              fontWeight="800"
              letterSpacing="1.2"
              fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
            >
              AGUA DE MESA
            </text>
          </g>

          {/* Logotipo Central 'starlife' */}
          <g transform="translate(160, 269)">
            {/* Texto de la marca en minúsculas */}
            <text
              x="0"
              y="0"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="28"
              fontWeight="900"
              letterSpacing="-0.6"
              fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
              filter={`url(#${uid}-text-shadow)`}
            >
              starlife
            </text>

            {/* Gota estilizada StarLife coronando la 'i' (Water droplet flourish) */}
            <g transform="translate(13.8, -19.5)">
              <path
                d="M 0 -8
                   C -2.4 -4.8, -4.5 -2.5, -4.5 0.5
                   C -4.5 3, -2.5 5, 0 5
                   C 2.5 5, 4.5 3, 4.5 0.5
                   C 4.5 -2.5, 2.4 -4.8, 0 -8
                   Z"
                fill="#38BDF8"
                stroke="#FFFFFF"
                strokeWidth="0.9"
              />
              {/* Punto de brillo en la gota */}
              <circle cx="-1.2" cy="0.2" r="1.1" fill="#FFFFFF" />
            </g>
          </g>

          {/* Subtítulo de calidad */}
          <text
            x="160"
            y="287"
            textAnchor="middle"
            fill="#E0F2FE"
            fontSize="7"
            fontWeight="700"
            letterSpacing="1.6"
            fontFamily="system-ui, -apple-system, sans-serif"
            opacity="0.95"
          >
            OZONIZADA • RETORNABLE
          </text>

          {/* Indicador inferior izquierdo: '100% PURA' */}
          <g transform="translate(104, 305)">
            <rect
              x="-24"
              y="-7"
              width="48"
              height="14"
              rx="7"
              fill="rgba(255, 255, 255, 0.16)"
              stroke="rgba(255, 255, 255, 0.45)"
              strokeWidth="0.8"
            />
            <text
              x="0"
              y="3.2"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="6.5"
              fontWeight="800"
              letterSpacing="0.6"
              fontFamily="system-ui, sans-serif"
            >
              100% PURA
            </text>
          </g>

          {/* Indicador inferior derecho: '20 L' */}
          <g transform="translate(216, 305)">
            <circle
              cx="0"
              cy="0"
              r="12.5"
              fill="#0284C7"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
            <text
              x="0"
              y="3.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="9.5"
              fontWeight="900"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              20 L
            </text>
          </g>

          {/* Reflejo brillante de estudio sobre el laminado de la etiqueta */}
          <path
            d="M 88 213 Q 100 216 112 214 L 112 322 Q 100 325 88 323 Z"
            fill={`url(#${uid}-label-sheen)`}
          />
        </g>

        {/* Línea de contorno y separación cilíndrica */}
        <path
          d="M 72 212 Q 160 220 248 212"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="1.2"
          strokeOpacity="0.5"
        />
        <path
          d="M 72 322 Q 160 330 248 322"
          fill="none"
          stroke="#0369A1"
          strokeWidth="1.6"
          strokeOpacity="0.65"
        />
      </g>

      {/* ============================================================ */}
      {/* 6. NERVADURA INFERIOR ANCHA (THICK LOWER REINFORCEMENT RIB)  */}
      {/* ============================================================ */}
      <g>
        <path
          d="M 72 338 Q 160 346 248 338 L 248 356 Q 160 364 72 356 Z"
          fill={`url(#${uid}-rib-gradient)`}
          opacity="0.6"
        />
        {/* Ranura profunda superior */}
        <path
          d="M 72 338 Q 160 346 248 338"
          fill="none"
          stroke="#075985"
          strokeWidth="2.5"
          strokeOpacity="0.7"
          strokeLinecap="round"
        />
        {/* Labio brillante inferior */}
        <path
          d="M 72 356 Q 160 364 248 356"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeOpacity="0.8"
          strokeLinecap="round"
        />
      </g>

      {/* ============================================================ */}
      {/* 7. BASE ROBUSTA Y REFORZADA (STURDY BEVELED BASE)            */}
      {/* ============================================================ */}
      <g>
        {/* Bisel del pedestal inferior */}
        <path
          d="M 72 398 C 72 407, 80 414, 88 414 Q 160 422, 232 414 C 240 414, 248 407, 248 398"
          fill="none"
          stroke="#0369A1"
          strokeWidth="2.5"
          strokeOpacity="0.85"
        />
        {/* Aro base de apoyo */}
        <path
          d="M 88 412 Q 160 420 232 412"
          fill="none"
          stroke="#BAE6FD"
          strokeWidth="1.8"
          strokeOpacity="0.8"
        />
        {/* Cavidad interior anti-succión (recessed cavity) */}
        <path
          d="M 124 416 Q 160 410 196 416"
          fill="none"
          stroke="#075985"
          strokeWidth="2.2"
          strokeOpacity="0.65"
          strokeLinecap="round"
        />
      </g>

      {/* ============================================================ */}
      {/* 8. REFLEJO DE ESTUDIO LATERAL (STUDIO SPECULAR HIGHLIGHT)    */}
      {/* ============================================================ */}
      {/* Destello vertical suave de izquierda a derecha (Softbox studio light) */}
      <path
        d="M 106 82
           C 92 95, 84 114, 84 135
           L 84 396
           L 95 396
           L 95 135
           C 95 116, 100 100, 114 86
           Z"
        fill={`url(#${uid}-specular-left)`}
        opacity="0.65"
        pointerEvents="none"
      />

      {/* Reflejo curvo del domo superior */}
      <path
        d="M 128 75 C 104 81, 82 102, 77 128"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeOpacity="0.7"
        strokeLinecap="round"
        pointerEvents="none"
      />

      {/* Rim light sutil en el borde derecho */}
      <path
        d="M 245 135 L 245 396"
        stroke="#BAE6FD"
        strokeWidth="1.2"
        strokeOpacity="0.45"
        strokeLinecap="round"
        pointerEvents="none"
      />

      {/* ============================================================ */}
      {/* 9. CUELLO Y TAPA AZUL PROFUNDO CON PRECINTO (CAP & COLLAR)   */}
      {/* ============================================================ */}
      <g>
        {/* Cuello cilíndrico de policarbonato */}
        <rect
          x="142"
          y="58"
          width="36"
          height="10"
          fill={`url(#${uid}-neck-poly)`}
          stroke="#0284C7"
          strokeWidth="1"
        />

        {/* Anillo de retención del cuello (Collar de agarre) */}
        <rect
          x="137"
          y="63"
          width="46"
          height="5.5"
          rx="2.5"
          fill={`url(#${uid}-neck-poly)`}
          stroke="#0284C7"
          strokeWidth="1"
        />

        {/* Cuerpo de la Tapa Azul Profundo (Tamper-evident Cap) */}
        <rect
          x="141"
          y="31"
          width="38"
          height="23"
          rx="3.5"
          fill={`url(#${uid}-cap-blue)`}
          stroke="#1E3A8A"
          strokeWidth="1"
        />

        {/* Corona superior redondeada de la tapa */}
        <ellipse cx="160" cy="32" rx="19" ry="3.2" fill="#3B82F6" fillOpacity="0.65" />
        <ellipse cx="156" cy="31.5" rx="13" ry="1.6" fill="#93C5FD" fillOpacity="0.55" />

        {/* Estrías verticales de agarre en la tapa */}
        <g stroke="#93C5FD" strokeWidth="1" strokeOpacity="0.4" strokeLinecap="round">
          <line x1="148" y1="35" x2="148" y2="48" />
          <line x1="154" y1="35" x2="154" y2="48" />
          <line x1="160" y1="35" x2="160" y2="48" />
          <line x1="166" y1="35" x2="166" y2="48" />
          <line x1="172" y1="35" x2="172" y2="48" />
        </g>

        {/* Reflejo vertical en el borde izquierdo de la tapa */}
        <line
          x1="143.5"
          y1="33"
          x2="143.5"
          y2="53"
          stroke="#93C5FD"
          strokeWidth="1.2"
          strokeOpacity="0.6"
          strokeLinecap="round"
        />

        {/* Precinto de Seguridad Inviolable (Tamper-evident tear band) */}
        <rect
          x="139"
          y="50"
          width="42"
          height="6.5"
          rx="1.5"
          fill={`url(#${uid}-seal-collar)`}
          stroke="#1E3A8A"
          strokeWidth="0.8"
        />

        {/* Línea de micro-perforaciones del precinto */}
        <line
          x1="140.5"
          y1="50.5"
          x2="179.5"
          y2="50.5"
          stroke="#BFDBFE"
          strokeWidth="0.9"
          strokeDasharray="2 1.5"
          strokeOpacity="0.9"
        />

        {/* Pestaña de apertura (Pull tab) */}
        <path
          d="M 179 51.5 L 183.5 52.5 L 183.5 54.5 L 179 55.5 Z"
          fill="#2563EB"
          stroke="#1E3A8A"
          strokeWidth="0.5"
        />
      </g>

      {/* ============================================================ */}
      {/* 10. BADGES Y CONTADORES ADICIONALES (PROPS: showBadge, cant) */}
      {/* ============================================================ */}
      {showBadge && (
        <g transform="translate(56, 52)" filter={`url(#${uid}-drop-shadow)`}>
          <rect
            x="-42"
            y="-12"
            width="84"
            height="24"
            rx="12"
            fill="#0284C7"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
          <text
            x="0"
            y="4.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="9"
            fontWeight="900"
            fontFamily="system-ui, -apple-system, sans-serif"
            letterSpacing="0.5"
          >
            20 LITROS
          </text>
        </g>
      )}

      {typeof cantidad === 'number' && cantidad > 0 && (
        <g transform="translate(254, 52)" filter={`url(#${uid}-drop-shadow)`}>
          <circle
            cx="0"
            cy="0"
            r="19"
            fill="#0284C7"
            stroke="#FFFFFF"
            strokeWidth="2.5"
          />
          <text
            x="0"
            y="5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize={cantidad >= 100 ? 10.5 : 13}
            fontWeight="900"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            x{cantidad}
          </text>
        </g>
      )}
    </svg>
  );
}

/**
 * SelloGarantiaSvg
 *
 * Sello de Garantía y Pureza 100% StarLife S.A.C.
 * Ideal para cuadros de venta, checkout, fichas técnicas y garantías comerciales.
 *
 * @param {Object} props
 * @param {string} [props.className='w-20 h-20'] - Clases Tailwind.
 * @param {number} [props.size=80] - Tamaño en píxeles si no se usa Tailwind.
 */
export function SelloGarantiaSvg({ className = 'w-20 h-20', size, ...props }) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9-_]/g, '_');

  const style = size ? { width: size, height: size } : undefined;

  return (
    <svg
      viewBox="0 0 160 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-label="Sello de Pureza Garantizada StarLife"
      role="img"
      {...props}
    >
      <defs>
        <linearGradient id={`${uid}-seal-gold`} x1="20" y1="20" x2="140" y2="140" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="50%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>

        <linearGradient id={`${uid}-droplet-grad`} x1="70" y1="55" x2="90" y2="95" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="40%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>

        <filter id={`${uid}-seal-shadow`} x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#075985" floodOpacity="0.25" />
        </filter>

        {/* Trayectoria circular para el texto perimetral */}
        <path
          id={`${uid}-text-path`}
          d="M 80 18 A 62 62 0 1 1 79.9 18"
          fill="none"
        />
      </defs>

      {/* Sello circular con doble anillo */}
      <g filter={`url(#${uid}-seal-shadow)`}>
        {/* Aro exterior almenado o suave */}
        <circle cx="80" cy="80" r="74" fill={`url(#${uid}-seal-gold)`} stroke="#FFFFFF" strokeWidth="2.5" />
        <circle cx="80" cy="80" r="66" fill="#0369A1" stroke="#BAE6FD" strokeWidth="1" strokeDasharray="3 2" />
        <circle cx="80" cy="80" r="48" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />
      </g>

      {/* Texto circular superior e inferior */}
      <text fill="#FFFFFF" fontSize="8" fontWeight="800" letterSpacing="2.2" fontFamily="system-ui, sans-serif">
        <textPath href={`#${uid}-text-path`} startOffset="50%" textAnchor="middle">
          ★ STARLIFE • PUREZA GARANTIZADA ★
        </textPath>
      </text>

      {/* Icono central de Gota de Agua 3D y Control de Calidad */}
      <g transform="translate(80, 78)">
        {/* Gota de agua */}
        <path
          d="M 0 -22
             C -9 -11, -16 -4, -16 5
             C -16 14, -9 20, 0 20
             C 9 20, 16 14, 16 5
             C 16 -4, 9 -11, 0 -22
             Z"
          fill={`url(#${uid}-droplet-grad)`}
          stroke="#0284C7"
          strokeWidth="1.2"
        />

        {/* Destello de brillo en la gota */}
        <path
          d="M -4 -4 C -8 1, -8 7, -5 11"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
        <circle cx="-3" cy="-7" r="1.4" fill="#FFFFFF" />

        {/* Checkmark de calidad sobre la gota */}
        <path
          d="M -5 5 L -1 9 L 7 1"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Subtítulo inferior dentro del círculo blanco */}
      <text
        x="80"
        y="114"
        textAnchor="middle"
        fill="#0369A1"
        fontSize="7"
        fontWeight="900"
        letterSpacing="0.8"
        fontFamily="system-ui, sans-serif"
      >
        100% CERTIFICADO
      </text>
    </svg>
  );
}

export default BidonStarLifeSvg;
