/** One line-icon set (cockpit-v0-design.md §Visual system: replaces the emoji tab icons). */

type P = { size?: number };

function base(children: React.ReactNode, size: number) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const HomeIcon = ({ size = 22 }: P) =>
  base(
    <>
      <path d="M4 11l8-7 8 7" />
      <path d="M6 9.5V20h12V9.5" />
    </>,
    size,
  );

export const TodayIcon = ({ size = 22 }: P) =>
  base(
    <>
      <path d="M4 13l3-8h10l3 8v6H4z" />
      <path d="M4 13h5l1 2h4l1-2h5" />
    </>,
    size,
  );

export const WsIcon = ({ size = 22 }: P) =>
  base(
    <>
      <path d="M4 6h16M4 12h16M4 18h10" />
    </>,
    size,
  );

export const ProjectsIcon = ({ size = 22 }: P) =>
  base(
    <>
      <path d="M3 7h7l2 2h9v10H3z" />
    </>,
    size,
  );

export const TasksIcon = ({ size = 22 }: P) =>
  base(
    <>
      <path d="M5 12l4 4 10-10" />
    </>,
    size,
  );

export const CalendarIcon = ({ size = 22 }: P) =>
  base(
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10h16M9 3v4M15 3v4" />
    </>,
    size,
  );

export const RefreshIcon = ({ size = 16 }: P) =>
  base(
    <>
      <path d="M20 11a8 8 0 10-2.3 5.7" />
      <path d="M20 5v6h-6" />
    </>,
    size,
  );

export const SearchIcon = ({ size = 16 }: P) =>
  base(
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" />
    </>,
    size,
  );

export const ChevronIcon = ({ size = 18 }: P) =>
  base(<path d="M9 6l6 6-6 6" />, size);

export const BackChevronIcon = ({ size = 16 }: P) =>
  base(<path d="M15 6l-6 6 6 6" />, size);

export const PinIcon = ({ size = 18 }: P) =>
  base(
    <>
      <path d="M9 4h6l-1 5 3 3H7l3-3z" />
      <path d="M12 12v7" />
    </>,
    size,
  );

/** ↗ marker for every external link. */
export const ExtGlyph = ({ size = 13 }: P) =>
  base(
    <>
      <path d="M7 17L17 7" />
      <path d="M9 7h8v8" />
    </>,
    size,
  );
