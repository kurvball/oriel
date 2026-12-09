const box = {
  width: 16,
  height: 16,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
} as const;

export function CloseMark() {
  return (
    <svg {...box} aria-hidden="true" focusable="false">
      <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
    </svg>
  );
}

export function ChevronMark() {
  return (
    <svg {...box} aria-hidden="true" focusable="false" data-slot="chevron">
      <path d="M6 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MoreMark() {
  return (
    <svg {...box} aria-hidden="true" focusable="false">
      <circle cx="3.5" cy="8" r="1" fill="currentColor" stroke="none" />
      <circle cx="8" cy="8" r="1" fill="currentColor" stroke="none" />
      <circle cx="12.5" cy="8" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function PlusMark() {
  return (
    <svg {...box} aria-hidden="true" focusable="false">
      <path d="M8 3.5v9M3.5 8h9" strokeLinecap="round" />
    </svg>
  );
}

export function ReplyMark() {
  return (
    <svg {...box} aria-hidden="true" focusable="false">
      <path d="M6.5 4L3 7.5 6.5 11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 7.5h6a4 4 0 0 1 4 4V12" strokeLinecap="round" />
    </svg>
  );
}

export function CheckMark() {
  return (
    <svg {...box} aria-hidden="true" focusable="false">
      <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CopyMark() {
  return (
    <svg {...box} aria-hidden="true" focusable="false">
      <rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.5" />
      <path d="M10.5 3.5V3a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v5.5a1 1 0 0 0 1 1h.5" strokeLinecap="round" />
    </svg>
  );
}

export function ClearedMark() {
  return (
    <svg {...box} aria-hidden="true" focusable="false">
      <path
        d="M3 4.5A1.5 1.5 0 0 1 4.5 3h7A1.5 1.5 0 0 1 13 4.5v5a1.5 1.5 0 0 1-1.5 1.5H7l-3 2.5V11h0"
        strokeLinejoin="round"
      />
      <path d="M2.5 2.5l11 11" strokeLinecap="round" />
    </svg>
  );
}

export function AlertMark() {
  return (
    <svg {...box} aria-hidden="true" focusable="false">
      <circle cx="8" cy="8" r="6" />
      <path d="M8 5v3.5" strokeLinecap="round" />
      <circle cx="8" cy="11" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function LockMark() {
  return (
    <svg {...box} aria-hidden="true" focusable="false">
      <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" strokeLinecap="round" />
    </svg>
  );
}

export function EyeMark() {
  return (
    <svg {...box} aria-hidden="true" focusable="false">
      <path d="M1.5 8s2.5-4.5 6.5-4.5S14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z" strokeLinejoin="round" />
      <circle cx="8" cy="8" r="2" />
    </svg>
  );
}

export function BackMark() {
  return (
    <svg {...box} aria-hidden="true" focusable="false">
      <path d="M9.5 4L5.5 8l4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ForwardMark() {
  return (
    <svg {...box} aria-hidden="true" focusable="false">
      <path d="M6.5 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ReloadMark() {
  return (
    <svg {...box} aria-hidden="true" focusable="false">
      <path d="M12.5 8a4.5 4.5 0 1 1-1.3-3.2" strokeLinecap="round" />
      <path d="M12.5 3v2.5H10" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SpeakerMark() {
  return (
    <svg {...box} aria-hidden="true" focusable="false">
      <path d="M2.5 6.25h2.25L8 3.5v9L4.75 9.75H2.5z" strokeLinejoin="round" />
      <path d="M10.5 6a2.75 2.75 0 0 1 0 4M12.25 4.25a5.25 5.25 0 0 1 0 7.5" strokeLinecap="round" />
    </svg>
  );
}

export function StopMark() {
  return (
    <svg {...box} aria-hidden="true" focusable="false">
      <rect x="4.5" y="4.5" width="7" height="7" rx="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
