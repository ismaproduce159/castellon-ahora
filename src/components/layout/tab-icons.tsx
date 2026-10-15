/**
 * Iconos propios de la barra de pestañas (rejilla de 24 px, trazo redondeado de 1,8 px).
 * Inactivos: contorno. Activos: relleno con un detalle en naranja azahar (color de marca).
 */
import type { SVGProps } from "react";

export type TabIconName = "home" | "transport" | "explore" | "map" | "promos";

const SUN = "var(--color-sun)";
const CUT = "#ffffff";

function Svg({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width={24} height={24} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props}>
      {children}
    </svg>
  );
}

const HOUSE = "M4 10.6 12 4l8 6.6V19a1.5 1.5 0 0 1-1.5 1.5h-4V16a2.5 2.5 0 0 0-5 0v4.5h-4A1.5 1.5 0 0 1 4 19z";
const PIN = "M12 21s-6.5-5.5-6.5-11a6.5 6.5 0 0 1 13 0c0 5.5-6.5 11-6.5 11z";
const TICKET = "M3.5 7A1.5 1.5 0 0 1 5 5.5h14A1.5 1.5 0 0 1 20.5 7v3a2 2 0 0 0 0 4v3a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17v-3a2 2 0 0 0 0-4z";

export function TabIcon({ name, active }: { name: TabIconName; active: boolean }) {
  switch (name) {
    case "home":
      return active ? (
        <Svg>
          <path d={HOUSE} fill="currentColor" />
          <circle cx="12" cy="10.4" r="1.6" fill={SUN} stroke="none" />
        </Svg>
      ) : (
        <Svg>
          <path d={HOUSE} />
        </Svg>
      );
    case "transport":
      return active ? (
        <Svg>
          <rect x="5" y="3.5" width="14" height="15" rx="3" fill="currentColor" />
          <rect x="7.4" y="6.6" width="9.2" height="5" rx="1.2" fill={CUT} stroke="none" />
          <circle cx="8.6" cy="15" r="1.2" fill={SUN} stroke="none" />
          <circle cx="15.4" cy="15" r="1.2" fill={SUN} stroke="none" />
          <path d="M7.6 18.5v2M16.4 18.5v2" />
        </Svg>
      ) : (
        <Svg>
          <rect x="5" y="3.5" width="14" height="15" rx="3" />
          <path d="M7.5 11.5h9M9.5 6h5M7.6 18.5v2M16.4 18.5v2" />
          <circle cx="8.6" cy="15" r="0.6" fill="currentColor" />
          <circle cx="15.4" cy="15" r="0.6" fill="currentColor" />
        </Svg>
      );
    case "explore":
      return active ? (
        <Svg>
          <circle cx="12" cy="12" r="8.6" fill="currentColor" />
          <path d="M15.6 8.4 13.4 13.4 10.6 10.6z" fill={SUN} stroke="none" />
          <path d="M8.4 15.6 10.6 10.6 13.4 13.4z" fill={CUT} stroke="none" />
        </Svg>
      ) : (
        <Svg>
          <circle cx="12" cy="12" r="8.6" />
          <path d="M15.6 8.4 13.4 13.4 8.4 15.6 10.6 10.6z" />
        </Svg>
      );
    case "map":
      return active ? (
        <Svg>
          <path d={PIN} fill="currentColor" />
          <circle cx="12" cy="10" r="2.5" fill={SUN} stroke="none" />
        </Svg>
      ) : (
        <Svg>
          <path d={PIN} />
          <circle cx="12" cy="10" r="2.4" />
        </Svg>
      );
    case "promos":
      return active ? (
        <Svg>
          <path d={TICKET} fill="currentColor" />
          <path d="M14.8 9.2 9.2 14.8" stroke={SUN} strokeWidth={2} />
          <circle cx="9.6" cy="9.6" r="1.3" fill={SUN} stroke="none" />
          <circle cx="14.4" cy="14.4" r="1.3" fill={SUN} stroke="none" />
        </Svg>
      ) : (
        <Svg>
          <path d={TICKET} />
          <path d="M14.8 9.2 9.2 14.8" />
          <circle cx="9.6" cy="9.6" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="14.4" cy="14.4" r="1.1" fill="currentColor" stroke="none" />
        </Svg>
      );
  }
}
