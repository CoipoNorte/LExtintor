import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

const base = (props: IconProps) => ({
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  ...props,
});

export function MusicIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9 17V5l11-2v12M9 8l11-2" />
      <ellipse cx="6" cy="17.5" rx="3" ry="2.5" />
      <ellipse cx="17" cy="15.5" rx="3" ry="2.5" />
    </svg>
  );
}

export function SaveIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 3h12l4 4v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2Z" />
      <path d="M7 3v6h9V3M7 21v-8h10v8M13 5v2" />
    </svg>
  );
}

export function FlameIcon(props: IconProps) {
  return (
    <svg {...base(props)} fill="none">
      <path
        d="M12.4 2.8c.9 4-2 5.3-2 7.5 0 1.4 1 2.4 2.3 2.4 1.7 0 2.6-1.5 2.5-3.2 2.1 1.7 3.3 4.3 3.3 6.6A6.5 6.5 0 0 1 12 22.5a6.5 6.5 0 0 1-6.5-6.4c0-4.9 4.6-7.4 6.9-13.3Z"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}

/** Lo que cabe en el bolsillo, dibujado a color para distinguirlo de un vistazo. */
export function HaulIcon({ kind, className }: { kind: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {kind === "manta" ? <><rect x="2" y="7" width="20" height="10" rx="5" fill="#d9573f" /><path d="M7 7h3v10H7zM14 7h3v10h-3z" fill="#fff6e4" /></>
        : kind === "termo" ? <><rect x="7" y="7" width="9" height="15" rx="2" fill="#4f8f9a" /><path d="M7 12h9v3H7z" fill="#fff6e4" /><rect x="8" y="2" width="7" height="4.500" rx="1.200" fill="#f2b53a" /><path d="M16 11h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-2" fill="none" stroke="#3b6d76" strokeWidth="1.600" /></>
        : kind === "canasta" ? <><path d="M5 11a7 7 0 0 1 14 0" fill="none" stroke="#a06f3f" strokeWidth="1.800" /><circle cx="9" cy="10" r="2.400" fill="#e0503f" /><circle cx="14" cy="10" r="2.400" fill="#8fb56b" /><path d="M3 11h18l-2 9a1.500 1.500 0 0 1-1.500 1h-11A1.500 1.500 0 0 1 5 20Z" fill="#c9945a" /></>
        : kind === "wine" ? <><path d="M10 2h4v5c0 1.6 2.4 2.6 2.4 5.4V21a1 1 0 0 1-1 1H8.600a1 1 0 0 1-1-1v-8.600C7.600 9.600 10 8.600 10 7Z" fill="#3f6b48" /><path d="M7.600 13h8.800v5H7.600z" fill="#fff0d0" /><circle cx="12" cy="15.500" r="1.500" fill="#7a4f9c" /><path d="M10 2h4v2.400h-4z" fill="#7a2f4a" /></>
        : kind === "sandwich" ? <><path d="M2.500 15 12 4.500 21.500 15Z" fill="#e8b873" /><path d="M2.500 15h19v2h-19z" fill="#7fae55" /><path d="M3 17h18v1.800H3z" fill="#d9483b" /><path d="M3 18.800h18v1.400a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" fill="#c98d4b" /></>
          : kind === "apple" ? <><path d="M12 8c-2-1.800-7.500-1.300-7.500 4.500 0 4.500 3 8.500 5.200 8.500 1 0 1.500-.5 2.300-.5s1.300.5 2.300.5c2.200 0 5.200-4 5.200-8.500C19.500 6.700 14 6.200 12 8Z" fill="#d9483b" /><path d="M12 8c0-2 .4-3.600 1.700-5" stroke="#6b4a30" strokeWidth="1.600" fill="none" strokeLinecap="round" /><path d="M13 5.500c1.500-2 3.600-2.200 5-1.700-.6 1.800-2.600 3-5 1.700Z" fill="#7fae55" /></>
            : <>{kind === "carrot" ? <><path d="M7 11 5.500 4l3 2.500L10 3l1 4 2.500-3.500.5 4L17.500 5 16 11Z" fill="#7fae55" /><path d="M7 12.500 8.500 6h2L12 12.500l1-6h2.500l1 6Z" fill="#ef8a33" /></> : <><circle cx="8" cy="9.500" r="3.200" fill="#d9483b" /><circle cx="15.500" cy="9.800" r="3" fill="#e8b83f" /><circle cx="11.800" cy="7.800" r="3" fill="#7fae55" /></>}<path d="M3 11.500h18l-2 8.300a1.500 1.500 0 0 1-1.500 1.200h-11A1.500 1.500 0 0 1 5 19.800Z" fill="#b98350" /><path d="M4 14.500h16M4.700 17.500h14.600" stroke="#8a5a38" strokeWidth="1.100" /></>}
    </svg>
  );
}

/** Emblemas de los vecinos del Forestal. */
export function TokenIcon({ id, className }: { id: string; className?: string }) {
  const flower = (color: string, heart: string) => <>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx="12" cy="7.2" r="3.500" fill={color} transform={`rotate(${a} 12 12)`} />)}<circle cx="12" cy="12" r="2.600" fill={heart} /></>;
  const art: Record<string, ReactNode> = {
    araucaria: <><path d="M11 9h2v12h-2z" fill="#7a5638" /><path d="M2.500 8.500C5 3.500 19 3.500 21.500 8.500 18 7.800 6 7.800 2.500 8.500Z" fill="#2f6a44" /><path d="M5 11.800c2.500-3 11.500-3 14 0-3-.6-11-.6-14 0Z" fill="#3f7a52" /><path d="M7.500 14.800c1.500-2.200 7.500-2.200 9 0-2-.5-7-.5-9 0Z" fill="#4f9a62" /></>,
    olla: <><path d="M4 10h16v6.500a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z" fill="#4a4a50" /><path d="M1.800 11.500h2.400v2.300H1.800zM19.800 11.500h2.400v2.300h-2.400z" fill="#4a4a50" /><path d="M3.500 8.200h17V10h-17z" fill="#8f969c" /><circle cx="12" cy="6.500" r="1.700" fill="#d9483b" /></>,
    uva: <>{[[8.500, 10], [12, 10], [15.500, 10], [10.200, 13.200], [13.800, 13.200], [12, 16.400]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.400" fill="#8a55b0" />)}<path d="M12 7.500c0-2 .6-3.500 1.700-4.500M13 6c2-1.800 4-1.600 5.500-.8-1 1.900-3.400 2.500-5.500.8Z" stroke="#4f7f35" strokeWidth="1.200" fill="#6fa04a" /></>,
    rosa: flower("#f48fb5", "#ffe08a"), cobre: flower("#b8733d", "#f0c28a"),
    zanahoria: <><path d="M8 9.500h8L12 21.500Z" fill="#ef8a33" /><path d="M11.500 9 7.500 3.500l3 1.500L12 2l1.500 3 3-1.500L12.500 9Z" fill="#6fa04a" /></>,
    manzana: <><path d="M12 8c-2-1.800-7.500-1.300-7.500 4.500 0 4.500 3 8.500 5.200 8.500 1 0 1.500-.5 2.300-.5s1.300.5 2.300.5c2.200 0 5.200-4 5.200-8.500C19.500 6.700 14 6.200 12 8Z" fill="#d9483b" /><path d="M13 5.500c1.500-2 3.600-2.200 5-1.700-.6 1.800-2.600 3-5 1.700Z" fill="#6fa04a" /></>,
    caracol: <><path d="M2.500 19.500c5-2 11 .3 15-1.500 2-1 1.500-5 1.500-7.500h2c.4 5 .3 10-4 10H3.500Z" fill="#dcc08a" /><circle cx="10" cy="12.500" r="6" fill="#c9823a" /><circle cx="10" cy="12.500" r="3.400" fill="#e8b06a" /><circle cx="10" cy="12.500" r="1.300" fill="#c9823a" /></>,
    volantin: <><path d="M12 2.500 19.500 10 12 17.500 4.500 10Z" fill="#d9402f" /><path d="M12 2.500 15.700 6.200 8.200 13.700 4.500 10Z" fill="#fffdf6" /><path d="M12 2.500 8.200 6.300 12 10l3.700-3.800Z" fill="#2f5fa8" /><path d="M12 17.500c2 1.500-2 2.500 0 4.500" stroke="#a9794c" strokeWidth="1.300" fill="none" /></>,
    chip: <><path d="M8 2v20M12 2v20M16 2v20M2 8h20M2 12h20M2 16h20" stroke="#c9a046" strokeWidth="1.600" /><rect x="5" y="5" width="14" height="14" rx="2" fill="#2f8f72" /><rect x="9" y="9" width="6" height="6" rx="1" fill="#8df5cb" /></>,
    gorro: <><path d="M6 12.500a4.300 4.300 0 0 1 1.500-8.200A5.200 5.200 0 0 1 12 2.500a5.200 5.200 0 0 1 4.500 1.800A4.300 4.300 0 0 1 18 12.500V17H6Z" fill="#fff9ec" stroke="#cdbb9b" strokeWidth="1" /><path d="M6 16h12v4.500H6z" fill="#c1452f" /><path d="M9.500 9v5M14.500 9v5" stroke="#cdbb9b" strokeWidth="1.200" strokeLinecap="round" /></>,
    tapa: <><circle cx="12" cy="12.5" r="9" fill="#a3231f" /><circle cx="12" cy="12" r="8" fill="#d9402f" /><path d="M9.300 4.500h5.400v15H9.300z" fill="#f3b53c" /><path d="M12 8c2 2.600 3 4 3 5.500a3 3 0 0 1-6 0C9 12 10 10.600 12 8Z" fill="#3a2c21" /></>,
    lingote: <><path d="M5 13h14l3 7.500H2Z" fill="#a86a2c" /><path d="M6 14h12l1.800 5H4.200Z" fill="#d99a4a" /><path d="M9 5.500h6l2.200 6H6.800Z" fill="#c98a3a" /><path d="M9.800 6.500h4.400l1.300 3.800H8.500Z" fill="#ffe0a0" /></>,
    mariquita: <><circle cx="12" cy="13.500" r="7" fill="#e0382f" /><path d="M7.500 8a4.800 4.800 0 0 1 9 0c-2.500 1.400-6.500 1.400-9 0Z" fill="#2b211c" /><path d="M11.500 9h1v11.500h-1z" fill="#2b211c" /><g fill="#2b211c"><circle cx="8.700" cy="12.500" r="1.400" /><circle cx="15.300" cy="12.500" r="1.400" /><circle cx="9.300" cy="17" r="1.300" /><circle cx="14.700" cy="17" r="1.300" /></g></>,
  };
  return <svg viewBox="0 0 24 24" className={className} aria-hidden="true">{art[id]}</svg>;
}

export function WaterDropIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 2.8c3.4 4.3 6 7.2 6 10.4a6 6 0 0 1-12 0c0-3.2 2.6-6.1 6-10.4Z" />
      <path d="M9 14.2c.3 1.6 1.3 2.5 2.8 2.7" />
    </svg>
  );
}

export function ExtinguisherIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9 8.2h5.4A2.6 2.6 0 0 1 17 10.8v8.4a1.8 1.8 0 0 1-1.8 1.8H9.8A1.8 1.8 0 0 1 8 19.2v-8.4A2.6 2.6 0 0 1 9 8.2Z" />
      <path d="M8.4 8.2V6.5h4.4v1.7M10.4 6.5V4.2h2.4v2.3" />
      <path d="M15.6 5.2h2.8v3.1l-2.5 1" />
      <path d="M11 12.2h2.5M11 15.4h2.5" />
    </svg>
  );
}

export function PauseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="7" y="5" width="3.4" height="14" rx="1.2" fill="currentColor" stroke="none" />
      <rect x="13.6" y="5" width="3.4" height="14" rx="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function BugIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      {/* Chinche / mariquita de debug */}
      <path d="M8.2 9.4a3.8 3.8 0 0 1 7.6 0" />
      <path d="M12 9.4v9.4" />
      <path d="M12 9.4c-2.6 0-4.4 1.6-4.4 4.4 0 3 1.7 5 4.4 5s4.4-2 4.4-5c0-2.8-1.8-4.4-4.4-4.4Z" />
      <path d="M9.6 6.4 8.2 4.6M14.4 6.4l1.4-1.8" />
      <path d="M7.6 11.4 4.8 10.4M7.5 14.2H4.6M7.9 17 5.4 18.4M16.4 11.4l2.8-1M16.5 14.2h2.9M16.1 17l2.5 1.4" />
    </svg>
  );
}

export function PlayIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8 5.2 19 12 8 18.8V5.2Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function SoundOnIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 9.5h3.4L12 5.6v12.8l-4.6-3.9H4v-5Z" />
      <path d="M15.4 8.4a5 5 0 0 1 0 7.2M18 5.8a8.7 8.7 0 0 1 0 12.4" />
    </svg>
  );
}

export function SoundOffIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 9.5h3.4L12 5.6v12.8l-4.6-3.9H4v-5Z" />
      <path d="m16 9.5 5 5M21 9.5l-5 5" />
    </svg>
  );
}

export function GyroIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M2.6 12S6 6.4 12 6.4 21.4 12 21.4 12 18 17.6 12 17.6 2.6 12 2.6 12Z" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M8.6 2.9c2.2-.8 4.6-.8 6.8 0M15.4 21.1c-2.2.8-4.6.8-6.8 0" />
    </svg>
  );
}

export function TiltIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="7.2" y="2.8" width="9.6" height="18.4" rx="2.4" />
      <path d="M10.5 5.4h3M2.6 9.2c-1 1.8-1 3.8 0 5.6M21.4 9.2c1 1.8 1 3.8 0 5.6" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function TrophyIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8 4h8v4.2a4 4 0 0 1-8 0V4Z" />
      <path d="M8 5H4.8v1.8A3.2 3.2 0 0 0 8 10M16 5h3.2v1.8A3.2 3.2 0 0 1 16 10" />
      <path d="M12 12.2v4.2M8.5 20.2h7M9.5 16.4h5v3.8h-5z" />
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 12h15M13.5 6.5 20 12l-6.5 5.5" />
    </svg>
  );
}

export function ArrowUpIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 20V4.5M5.5 11 12 4.5 18.5 11" />
    </svg>
  );
}

export function BuildingIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 21V4.8L13 2.5V21M13 8.5h7V21M2.5 21h19" />
      <path d="M7.2 7.5h2.2M7.2 11h2.2M7.2 14.5h2.2M16 12h1.6M16 15.5h1.6" />
    </svg>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.2V12l3.2 2" />
    </svg>
  );
}

export function SmokeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5.5 16.5a3.5 3.5 0 0 1-.3-7 5 5 0 0 1 9.5-1.7 4.1 4.1 0 0 1 4.2 4.1 3.7 3.7 0 0 1-3.7 3.7" />
      <path d="M6.5 20.5c1.3-1.3 2.6-1.3 3.9 0 1.3-1.3 2.6-1.3 3.9 0 1.3-1.3 2.6-1.3 3.9 0" />
    </svg>
  );
}

export function StairsIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 20.5h5v-4h4.5v-4H17v-4h4" />
      <path d="M19 3.5v5h-5" />
    </svg>
  );
}

export function MapIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 5.5 9 3l6 2.5L21 3v15.5L15 21l-6-2.5L3 21V5.5Z" />
      <path d="M9 3v15.5M15 5.5V21" />
    </svg>
  );
}

/** MiPudu: el huevo con su pantalla y sus tres botones. */
export function PetIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 2.500c4.500 0 8 5.500 8 10.500a8 8 0 0 1-16 0c0-5 3.500-10.500 8-10.500Z" />
      <rect x="8" y="8" width="8" height="6" rx="1.200" /><path d="M10.500 10.500v1M13.500 10.500v1M9 17.500h.01M12 18h.01M15 17.500h.01" />
    </svg>
  );
}

export function BackpackIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 10.500a7 7 0 0 1 14 0V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z" />
      <path d="M9 4V3.500A1.500 1.500 0 0 1 10.500 2h3A1.500 1.500 0 0 1 15 3.500V4M8.500 21v-5.500a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1V21M9 10h6" />
    </svg>
  );
}

export function LocateIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="6.500" /><circle cx="12" cy="12" r="1.800" fill="currentColor" />
      <path d="M12 2v3.500M12 18.500V22M2 12h3.500M18.500 12H22" />
    </svg>
  );
}

export function RadioIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8 7V2M6 7h11a1.500 1.500 0 0 1 1.500 1.500v12A1.500 1.500 0 0 1 17 22H7a1.500 1.500 0 0 1-1.500-1.500v-12A1.500 1.500 0 0 1 7 7" />
      <path d="M9 11h6M9 14h6" /><circle cx="12" cy="18" r="1.300" />
    </svg>
  );
}
export function CameraIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 10.500V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4.500l1.500 3V18H2.500v-4.500Z" />
      <circle cx="12" cy="9.500" r="3.200" /><path d="M6 18v3h12v-3M6.800 7h.1" />
    </svg>
  );
}

export function AlbumIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 4a2 2 0 0 1 2-2h12v20H7a2 2 0 0 1-2-2ZM8.500 2v20" />
      <path d="M11.500 7h5v6h-5ZM11.500 16.500h5" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function RestartIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20 11.2A8 8 0 1 1 17.6 5M20 3.4V8h-4.7" />
    </svg>
  );
}

export function HomeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m3.5 10.5 8.5-7 8.5 7" />
      <path d="M5.6 9.4V20h12.8V9.4M10 20v-5.4h4V20" />
    </svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m9 5 7 7-7 7" />
    </svg>
  );
}

export function KeyboardIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="2.5" y="6" width="19" height="12" rx="2.2" />
      <path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M6 13.4h.01M9.5 13.4h.01M13 13.4h.01M16.5 13.4h.01M7.5 15.8h9" />
    </svg>
  );
}

export function JoystickIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="8.5" r="3.2" />
      <path d="M12 11.7V18M7.5 21h9M8.5 18h7" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m4.5 12.5 5 5 10-11" />
    </svg>
  );
}

export function SparkIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 2.8c.7 4.8 1.9 6.6 7.2 7.7-5.3 1.1-6.5 2.9-7.2 7.7-.7-4.8-1.9-6.6-7.2-7.7 5.3-1.1 6.5-2.9 7.2-7.7Z" fill="currentColor" stroke="none" />
      <path d="M19 16.2c.3 2.1.8 2.8 3 3.3-2.2.5-2.7 1.2-3 3.3-.3-2.1-.8-2.8-3-3.3 2.2-.5 2.7-1.2 3-3.3Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function FullscreenIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  );
}

export function ExitFullscreenIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
    </svg>
  );
}

export function ExitIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9" />
    </svg>
  );
}

export function GearIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 3v2.6M12 18.4V21M3 12h2.6M18.4 12H21M5.6 5.6l1.9 1.9M16.5 16.5l1.9 1.9M18.4 5.6l-1.9 1.9M7.5 16.5l-1.9 1.9" />
      <circle cx="12" cy="12" r="6.4" />
    </svg>
  );
}
export function HelpIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8.2 8.6a3.9 3.9 0 1 1 5.6 3.5c-1.2.6-1.8 1.3-1.8 2.6" />
      <circle cx="12" cy="18.6" r=".6" fill="currentColor" />
    </svg>
  );
}
export function LockIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="5" y="10.5" width="14" height="9.5" rx="3" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.4v2" />
    </svg>
  );
}
export function RabbitIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9.2 10C8.3 7.6 7.6 4.4 8.8 3.6c1.2-.7 2.3 2.4 2.6 5.4M14.8 10c.9-2.4 1.6-5.6.4-6.4-1.2-.7-2.3 2.4-2.6 5.4" />
      <ellipse cx="12" cy="15" rx="5.6" ry="5" />
      <path d="M10 14.4v.2M14 14.4v.2" />
    </svg>
  );
}
export function ServerIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M4 3.500h16v7H4zM4 13.500h16v7H4zM7.500 7h.1M11 7h5.500M7.500 17h.1M11 17h5.500" />
    </svg>
  );
}

export function FlaskIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M9 3h6M10 3v6L4.700 18a2 2 0 0 0 1.700 3h11.200a2 2 0 0 0 1.700-3L14 9V3M7.500 14.500h9M11 17.500h.1" />
    </svg>
  );
}

export function AnvilIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M8 9h12v3.500c-3 0-5 1.500-5 3.500l2.500 4h-9L11 16c0-2-1-3-3-3.500ZM8 9H2.500c.5 2.500 2.500 3.500 5.500 3.500M10 5.500V3M14 5l1.500-2M18 6l2-1.500" />
    </svg>
  );
}

export function PanIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M2.500 13h13v2.500a4 4 0 0 1-4 4h-5a4 4 0 0 1-4-4ZM15.500 14.500 22 11.500M6 9.500c-1.200-1.500 1.200-2.500 0-4.500M11 9.500c-1.200-1.500 1.200-2.500 0-4.500" />
    </svg>
  );
}

export function PumpIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M5 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16M3.5 21h12M7.5 6.5h4v4h-4z" />
      <path d="M14 12h1.5a1.5 1.5 0 0 1 1.5 1.5V17a1.6 1.6 0 0 0 3.2 0V9.5L17 6.3" />
    </svg>
  );
}

export function TreeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3 7 9.5h2.4L5.5 15H11v5h2v-5h5.5l-3.9-5.5H17z" />
    </svg>
  );
}

/** Brand mark: la cabeza de Momo, vizcacha bombera. */
export function MomoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {[-1, 1].map((side) => (
        <g key={side} transform={`rotate(${side * 27} ${32 + side * 14} 26)`} stroke="#241b14">
          <ellipse cx={32 + side * 14} cy="13" rx="6.500" ry="12" fill="#cbb596" strokeWidth="2.600" />
          <ellipse cx={32 + side * 14} cy="15" rx="3" ry="7.500" fill="#d99f90" strokeWidth="1.600" />
        </g>
      ))}
      <ellipse cx="32" cy="37" rx="22" ry="21" fill="#cbb596" stroke="#241b14" strokeWidth="2.6" />
      <path d="M10 31c0-13 9-20 22-20s22 7 22 20H10Z" fill="#eeb447" stroke="#241b14" strokeWidth="2.6" />
      <rect x="6" y="27" width="52" height="7" rx="3.5" fill="#eeb447" stroke="#241b14" strokeWidth="2.6" />
      <path d="M26 25.5h12v9.5a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3v-9.5Z" fill="#ed6a36" stroke="#241b14" strokeWidth="2" />
      <circle cx="24.5" cy="41" r="3.2" fill="#241b14" />
      <circle cx="39.5" cy="41" r="3.2" fill="#241b14" />
      <circle cx="25.6" cy="39.9" r="1" fill="#fff" />
      <circle cx="40.6" cy="39.9" r="1" fill="#fff" />
      <ellipse cx="32" cy="51" rx="12" ry="6" fill="#fbf2e0" />
      <path d="M22 47 6 44M22 50 6 51M42 47l16-3M42 50l16 1" stroke="#3a2f2b" strokeWidth="1.200" strokeLinecap="round" />
      <ellipse cx="32" cy="47.500" rx="3.600" ry="2.600" fill="#a8625f" />
      <path d="M28 51.5c1.2 1.5 6.8 1.5 8 0" stroke="#241b14" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function FoxIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 4.5 8.2 8a9.5 9.5 0 0 1 7.6 0L20 4.500l-.4 7.200c-.3 4.300-3.900 8.300-7.600 8.300s-7.300-4-7.600-8.300z" fill="#ee8a45" />
      <path d="M4.600 12.800c2.800-.4 5.200 1.700 7.400 7.200 2.200-5.500 4.600-7.600 7.400-7.200" fill="#fff6ea" />
      <path d="M8.900 12v.3M15.100 12v.3" strokeWidth="2.600" />
      <path d="M12 19.700v.1" strokeWidth="2.800" />
    </svg>
  );
}

export function GoalIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 21V4M6 4.500c4-2 7 2 12 0v8.500c-5 2-8-2-12 0" />
    </svg>
  );
}

export function ShovelIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M15.500 3.500l5 5M18 6l-8.500 8.500" />
      <path d="M7.500 11l5.500 5.500-2 2.500c-1.800 2-5.300 2-7.500 1.500-.5-2.200-.5-5.700 1.500-7.500z" fill="#c4ced6" />
    </svg>
  );
}
