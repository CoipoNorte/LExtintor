import type { SVGProps } from "react";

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
export function TreeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3 7 9.5h2.4L5.5 15H11v5h2v-5h5.5l-3.9-5.5H17z" />
    </svg>
  );
}

/** Brand mark: a tiny rat firefighter head. */
export function MomoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="16" cy="21" r="10" fill="#f3d4bd" stroke="#241b14" strokeWidth="2.6" />
      <circle cx="48" cy="21" r="10" fill="#f3d4bd" stroke="#241b14" strokeWidth="2.6" />
      <circle cx="16" cy="21" r="5" fill="#e8a795" stroke="#241b14" strokeWidth="1.8" />
      <circle cx="48" cy="21" r="5" fill="#e8a795" stroke="#241b14" strokeWidth="1.8" />
      <ellipse cx="32" cy="37" rx="22" ry="21" fill="#f3e2cb" stroke="#241b14" strokeWidth="2.6" />
      <path d="M10 31c0-13 9-20 22-20s22 7 22 20H10Z" fill="#eeb447" stroke="#241b14" strokeWidth="2.6" />
      <rect x="6" y="27" width="52" height="7" rx="3.5" fill="#eeb447" stroke="#241b14" strokeWidth="2.6" />
      <path d="M26 25.5h12v9.5a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3v-9.5Z" fill="#ed6a36" stroke="#241b14" strokeWidth="2" />
      <circle cx="24.5" cy="41" r="3.2" fill="#241b14" />
      <circle cx="39.5" cy="41" r="3.2" fill="#241b14" />
      <circle cx="25.6" cy="39.9" r="1" fill="#fff" />
      <circle cx="40.6" cy="39.9" r="1" fill="#fff" />
      <ellipse cx="32" cy="48" rx="4.4" ry="3.2" fill="#e8a795" />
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
