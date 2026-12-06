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

export function AlertMark() {
  return (
    <svg {...box} aria-hidden="true" focusable="false">
      <circle cx="8" cy="8" r="6" />
      <path d="M8 5v3.5" strokeLinecap="round" />
      <circle cx="8" cy="11" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  );
}
