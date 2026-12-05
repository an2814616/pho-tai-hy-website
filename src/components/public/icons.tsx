import type { SVGProps } from "react";

/** Icon nét mảnh (1.5px) tự vẽ – không cần thư viện. Mặc định ẩn với trình đọc màn hình. */
function Icon({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export function PhoneIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M5 4h3.2l1.6 4-2 1.3a10.5 10.5 0 0 0 4.9 4.9l1.3-2 4 1.6V17a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z" />
    </Icon>
  );
}

export function ChatIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5Z" />
      <path d="M8 9h8M8 12h5" />
    </Icon>
  );
}

/** Logo Facebook (chữ "f", tô đặc) – cho nút mạng xã hội, khách nhận ra ngay. */
export function FacebookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon fill="currentColor" stroke="none" {...props}>
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.8 1.3-3.8 3.8v2.4H8v3h2.5V21h3Z" />
    </Icon>
  );
}

/** Logo TikTok (nốt nhạc, tô đặc). */
export function TikTokIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon fill="currentColor" stroke="none" {...props}>
      <path d="M16.6 3h-3.1v12.2a2.7 2.7 0 1 1-2.7-2.7c.3 0 .5 0 .8.1V9.4a5.8 5.8 0 1 0 5 5.8V9.1a7.4 7.4 0 0 0 4.4 1.4V7.4A4.4 4.4 0 0 1 16.6 3Z" />
    </Icon>
  );
}

/** Túi mang về – nút giỏ hàng. */
export function BagIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M5 8h14l-1.2 11.1a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9L5 8Z" />
      <path d="M9 10V7a3 3 0 0 1 6 0v3" />
    </Icon>
  );
}

/** Xe máy – giao tận nơi. */
export function ScooterIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="6" cy="17" r="2.5" />
      <circle cx="18" cy="17" r="2.5" />
      <path d="M8.5 17h6.5l2-6h-4" />
      <path d="M13 11 11 6H8.5M3.5 13h6" />
    </Icon>
  );
}

export function CheckIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Icon>
  );
}

export function CopyIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="1.5" />
      <path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
    </Icon>
  );
}

export function TrashIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M4.5 7h15M10 4h4M6.5 7l.8 12a1.5 1.5 0 0 0 1.5 1.4h6.4a1.5 1.5 0 0 0 1.5-1.4l.8-12" />
      <path d="M10 11v5.5M14 11v5.5" />
    </Icon>
  );
}

export function PinIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21Z" />
      <circle cx="12" cy="10" r="2.3" />
    </Icon>
  );
}

export function ClockIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </Icon>
  );
}

export function ArrowRightIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Icon>
  );
}

/** Cuốn thực đơn mở – ô "Thực đơn" ở thanh dưới đáy. */
export function MenuBookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5Z" />
      <path d="M12 6.5v13M7 9h2.5M7 12h2.5M14.5 9H17M14.5 12H17" />
    </Icon>
  );
}

export function MenuIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Icon>
  );
}

export function CloseIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Icon>
  );
}

/* ——— Hoạ tiết trang trí (nét mảnh, tự vẽ, màu theo `currentColor`; chỉ để trang trí nên ẩn với trình đọc màn hình) ——— */

function Motif({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

/**
 * Tô phở bốc khói, đôi đũa gác miệng tô.
 * Khói nằm trong `.motif-steam`; đặt class `steam-rise` lên SVG (hoặc thẻ cha) để khói bay nhẹ (CSS trong globals.css).
 */
export function BowlMotif(props: SVGProps<SVGSVGElement>) {
  return (
    <Motif {...props}>
      <g className="motif-steam">
        <path d="M44 42c-5-6 5-10 0-17s5-10 0-15" />
        <path d="M58 40c-5-6 5-10 0-17s5-10 0-15" />
        <path d="M72 42c-5-6 5-10 0-17" />
      </g>
      <path d="M12 58h96" />
      <path d="M16 58c2 24 20 38 44 38s42-14 44-38" />
      <path d="M46 96l-3 10h34l-3-10" />
      <path d="M30 70c10 5 50 5 60 0" />
      <path d="M68 54 108 16M76 56l36-34" />
    </Motif>
  );
}

const ANISE_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

/** Hoa hồi 8 cánh. */
export function StarAniseMotif(props: SVGProps<SVGSVGElement>) {
  return (
    <Motif {...props}>
      {ANISE_ANGLES.map((a) => (
        <g key={a} transform={`rotate(${a} 60 60)`}>
          <path d="M60 56c-6-12-7-28 0-42 7 14 6 30 0 42Z" />
          <circle cx="60" cy="34" r="2.6" />
        </g>
      ))}
      <circle cx="60" cy="60" r="4" />
    </Motif>
  );
}

/** Nhánh rau thơm (húng quế). */
export function HerbMotif(props: SVGProps<SVGSVGElement>) {
  return (
    <Motif {...props}>
      <path d="M18 108C38 86 58 56 100 14" />
      <path d="M36 88c-12-1-20-9-21-20 11 0 19 8 21 20Z" />
      <path d="M38 86c1-12 9-20 20-21 0 11-8 19-20 21Z" />
      <path d="M54 66c-12-1-20-9-21-20 11 0 19 8 21 20Z" />
      <path d="M56 64c1-12 9-20 20-21 0 11-8 19-20 21Z" />
      <path d="M72 46c-11-2-18-10-18-20 10 1 17 9 18 20Z" />
      <path d="M74 44c2-11 10-18 20-18-1 10-9 17-20 18Z" />
      <path d="M90 28c-2-7 2-14 10-16 1 8-3 14-10 16Z" />
    </Motif>
  );
}

/** Dải phân cách: nét – hoa hồi nhỏ – nét. */
export function Ornament(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 160 16"
      width="160"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1}
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path d="M2 8h58M100 8h58" />
      <circle cx="64" cy="8" r="1.2" fill="currentColor" />
      <circle cx="96" cy="8" r="1.2" fill="currentColor" />
      {ANISE_ANGLES.map((a) => (
        <path key={a} d="M80 8c-1-2.4-1.2-4.6 0-7 1.2 2.4 1 4.6 0 7Z" transform={`rotate(${a} 80 8)`} />
      ))}
    </svg>
  );
}
