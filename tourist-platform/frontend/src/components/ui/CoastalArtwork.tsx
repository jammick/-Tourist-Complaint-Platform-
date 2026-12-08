import { cn } from '../../utils/cn';

export type VisualArtworkKind =
  | 'photo'
  | 'order'
  | 'receipt'
  | 'chat'
  | 'contract'
  | 'ticket';

export function resolveArtworkKind(categoryOrTitle: string): VisualArtworkKind {
  const text = categoryOrTitle.toLowerCase();
  if (text.includes('照片') || text.includes('实拍') || text.includes('现场') || text.includes('room') || text.includes('photo')) {
    return 'photo';
  }
  if (text.includes('订单') || text.includes('预订') || text.includes('ota') || text.includes('order')) {
    return 'order';
  }
  if (text.includes('合同') || text.includes('协议') || text.includes('contract')) {
    return 'contract';
  }
  if (text.includes('票') || text.includes('景区') || text.includes('ticket')) {
    return 'ticket';
  }
  if (text.includes('沟通') || text.includes('聊天') || text.includes('记录') || text.includes('录音') || text.includes('chat')) {
    return 'chat';
  }
  return 'receipt';
}

/**
 * Monochrome Swiss Editorial Topographic Contour & Coordinate Hairline Art.
 * Zero blue/color gradients — pure architectural black, silver & hairline geometry.
 */
export function HaizhouCoastalPanorama({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 640 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('w-full h-full select-none', className)}
      preserveAspectRatio="xMidYMid slice"
    >
      {/* Fine Architectural Coordinate Crosshairs */}
      <line x1="0" y1="130" x2="640" y2="130" stroke="hsla(0,0%,100%,0.07)" strokeDasharray="2 6" />
      <line x1="480" y1="0" x2="480" y2="260" stroke="hsla(0,0%,100%,0.07)" strokeDasharray="2 6" />

      {/* Concentric Precision Meridian Rings */}
      <circle cx="480" cy="130" r="56" stroke="hsla(0,0%,100%,0.16)" strokeWidth="0.9" />
      <circle cx="480" cy="130" r="108" stroke="hsla(0,0%,100%,0.11)" strokeWidth="0.8" strokeDasharray="3 5" />
      <circle cx="480" cy="130" r="168" stroke="hsla(0,0%,100%,0.07)" strokeWidth="0.8" />
      <circle cx="480" cy="130" r="236" stroke="hsla(0,0%,100%,0.04)" strokeWidth="0.8" />

      {/* Precision Center Focal Point */}
      <circle cx="480" cy="130" r="3" fill="hsla(0,0%,100%,0.85)" />
      <line x1="468" y1="130" x2="492" y2="130" stroke="hsla(0,0%,100%,0.45)" strokeWidth="0.8" />
      <line x1="480" y1="118" x2="480" y2="142" stroke="hsla(0,0%,100%,0.45)" strokeWidth="0.8" />

      {/* Minimalist Topographic Contour Waves */}
      <path
        d="M0 194 C130 164, 240 218, 375 182 C485 152, 565 188, 640 166"
        stroke="hsla(0,0%,100%,0.18)"
        strokeWidth="1"
      />
      <path
        d="M0 212 C145 182, 260 232, 395 198 C500 170, 575 204, 640 184"
        stroke="hsla(0,0%,100%,0.12)"
        strokeWidth="1"
      />
      <path
        d="M0 230 C160 202, 280 248, 415 214 C515 188, 585 218, 640 202"
        stroke="hsla(0,0%,100%,0.07)"
        strokeWidth="1"
      />

      {/* Precision Editorial Coordinate Annotation */}
      <text
        x="520"
        y="42"
        fill="hsla(0,0%,100%,0.38)"
        fontSize="10"
        fontFamily="JetBrains Mono, monospace"
        letterSpacing="1.5"
      >
        34°36&apos;N / 119°13&apos;E
      </text>
      <text
        x="520"
        y="56"
        fill="hsla(0,0%,100%,0.22)"
        fontSize="9"
        fontFamily="JetBrains Mono, monospace"
        letterSpacing="1.2"
      >
        SECTOR · HAIZHOU
      </text>
    </svg>
  );
}

/**
 * Monochrome Editorial Technical Drafting Illustrations for 4:3 Evidence Cards.
 */
export function EvidenceIllustration({
  kind,
  className,
}: {
  kind: VisualArtworkKind;
  className?: string;
}) {
  if (kind === 'photo') {
    return (
      <svg
        viewBox="0 0 400 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={cn('w-full h-full select-none', className)}
        preserveAspectRatio="xMidYMid slice"
      >
        <rect width="400" height="300" fill="hsl(0, 0%, 96%)" />
        {/* Architectural Window Aperture */}
        <rect x="34" y="24" width="332" height="222" fill="hsl(0, 0%, 100%)" stroke="hsl(240, 6%, 10%)" strokeWidth="1.5" />
        {/* Blocked Annex Elevation Wireframe */}
        <rect x="116" y="38" width="236" height="138" fill="hsl(240, 5%, 94%)" stroke="hsl(240, 5%, 74%)" strokeWidth="1" />
        {[136, 192, 248, 304].map((x) => (
          <g key={x}>
            <rect x={x} y="60" width="34" height="24" fill="hsl(0,0%,100%)" stroke="hsl(240, 5%, 56%)" strokeWidth="1" />
            <circle cx={x + 12} cy="72" r="6" stroke="hsl(240, 6%, 22%)" strokeWidth="1" />
            <rect x={x} y="106" width="34" height="24" fill="hsl(0,0%,100%)" stroke="hsl(240, 5%, 56%)" strokeWidth="1" />
            <circle cx={x + 12} cy="118" r="6" stroke="hsl(240, 6%, 22%)" strokeWidth="1" />
          </g>
        ))}
        {/* Parking Lot Perspective Grid */}
        <rect x="42" y="176" width="316" height="62" fill="hsl(240, 6%, 14%)" />
        <line x1="104" y1="184" x2="84" y2="234" stroke="hsla(0,0%,100%,0.35)" strokeWidth="1.2" />
        <line x1="176" y1="184" x2="162" y2="234" stroke="hsla(0,0%,100%,0.35)" strokeWidth="1.2" />
        <line x1="248" y1="184" x2="238" y2="234" stroke="hsla(0,0%,100%,0.35)" strokeWidth="1.2" />
        <line x1="316" y1="184" x2="310" y2="234" stroke="hsla(0,0%,100%,0.35)" strokeWidth="1.2" />
        <rect x="112" y="196" width="42" height="22" rx="4" fill="hsl(0, 0%, 92%)" />
        <rect x="188" y="194" width="44" height="24" rx="4" fill="hsl(240, 5%, 68%)" />

        {/* Mullion & Viewfinder Corner Brackets */}
        <line x1="200" y1="24" x2="200" y2="246" stroke="hsl(240, 6%, 10%)" strokeWidth="2" />
        <path d="M46 48 V36 H58 M354 48 V36 H342 M46 222 V234 H58 M354 222 V234 H342" stroke="hsl(240, 6%, 10%)" strokeWidth="1.5" />

        {/* Minimal Monochrome EXIF Strip */}
        <rect x="34" y="256" width="332" height="24" fill="hsl(240, 6%, 7%)" />
        <text x="46" y="272" fill="hsl(0, 0%, 98%)" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
          FIG.01 · 3F-实拍取证 · 15:42:08
        </text>
      </svg>
    );
  }

  if (kind === 'order') {
    return (
      <svg
        viewBox="0 0 400 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={cn('w-full h-full select-none', className)}
        preserveAspectRatio="xMidYMid slice"
      >
        <rect width="400" height="300" fill="hsl(0, 0%, 96%)" />
        <rect x="44" y="22" width="312" height="256" rx="8" fill="hsl(0, 0%, 100%)" stroke="hsl(240, 6%, 10%)" strokeWidth="1.4" />
        <rect x="44" y="22" width="312" height="68" rx="8" fill="hsl(240, 6%, 6%)" />
        <text x="64" y="52" fill="hsl(0, 0%, 100%)" fontSize="13.5" fontWeight="600" fontFamily="PingFang SC, Microsoft YaHei, sans-serif">
          180° 全海景豪华大床房
        </text>
        <text x="64" y="72" fill="hsla(0, 0%, 100%, 0.65)" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
          ORDER VOUCHER · 2 NIGHTS · CONFIRMED
        </text>

        <rect x="64" y="112" width="150" height="8" rx="2" fill="hsl(240, 5%, 84%)" />
        <rect x="64" y="128" width="212" height="7" rx="2" fill="hsl(240, 5%, 90%)" />
        <line x1="64" y1="156" x2="336" y2="156" stroke="hsl(240, 5%, 86%)" strokeDasharray="3 4" />

        <text x="64" y="186" fill="hsl(240, 4%, 46%)" fontSize="11" fontFamily="PingFang SC, Microsoft YaHei, sans-serif">
          实付金额
        </text>
        <text x="64" y="216" fill="hsl(240, 6%, 6%)" fontSize="24" fontWeight="700" fontFamily="JetBrains Mono, monospace">
          ¥1,680.00
        </text>

        <rect x="252" y="190" width="84" height="26" rx="4" fill="hsl(240, 6%, 6%)" />
        <text x="294" y="207" textAnchor="middle" fill="hsl(0, 0%, 100%)" fontSize="11" fontFamily="JetBrains Mono, monospace">
          PAID ✓
        </text>

        <line x1="64" y1="244" x2="336" y2="244" stroke="hsl(240, 5%, 90%)" />
        <text x="64" y="262" fill="hsl(240, 4%, 46%)" fontSize="10" fontFamily="JetBrains Mono, monospace">
          REF · OTA-20261205-88921
        </text>
      </svg>
    );
  }

  if (kind === 'chat') {
    return (
      <svg
        viewBox="0 0 400 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={cn('w-full h-full select-none', className)}
        preserveAspectRatio="xMidYMid slice"
      >
        <rect width="400" height="300" fill="hsl(0, 0%, 96%)" />
        <rect x="44" y="20" width="312" height="260" rx="8" fill="hsl(0, 0%, 100%)" stroke="hsl(240, 6%, 10%)" strokeWidth="1.4" />
        <line x1="44" y1="56" x2="356" y2="56" stroke="hsl(240, 5%, 88%)" />
        <text x="64" y="42" fill="hsl(240, 6%, 8%)" fontSize="11.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          TRANSCRIPT · 沟通取证记录
        </text>

        <rect x="64" y="76" width="198" height="44" rx="6" fill="hsl(240, 5%, 95%)" stroke="hsl(240, 5%, 86%)" />
        <rect x="78" y="90" width="150" height="7" rx="2" fill="hsl(240, 5%, 45%)" />
        <rect x="78" y="103" width="106" height="7" rx="2" fill="hsl(240, 5%, 68%)" />

        <rect x="138" y="136" width="198" height="44" rx="6" fill="hsl(240, 6%, 8%)" />
        <rect x="152" y="150" width="154" height="7" rx="2" fill="hsla(0, 0%, 100%, 0.9)" />
        <rect x="152" y="163" width="114" height="7" rx="2" fill="hsla(0, 0%, 100%, 0.5)" />

        {/* 197 Historias 1px Minimal Audio Scrubber */}
        <line x1="64" y1="214" x2="336" y2="214" stroke="hsl(240, 5%, 88%)" />
        <rect x="64" y="228" width="272" height="32" rx="4" fill="hsl(0, 0%, 98%)" stroke="hsl(240, 5%, 85%)" />
        <polygon points="80,238 80,250 90,244" fill="hsl(240, 6%, 8%)" />
        {[106, 114, 122, 130, 138, 146, 154, 162, 170, 178, 186, 194, 202, 210, 218, 226, 234, 242].map((x, idx) => (
          <line
            key={x}
            x1={x}
            y1={244 - (idx % 3 === 0 ? 8 : idx % 2 === 0 ? 5 : 3)}
            x2={x}
            y2={244 + (idx % 3 === 0 ? 8 : idx % 2 === 0 ? 5 : 3)}
            stroke={idx < 10 ? 'hsl(240, 6%, 8%)' : 'hsl(240, 5%, 76%)'}
            strokeWidth="1.5"
          />
        ))}
        <text x="290" y="248" fill="hsl(240, 4%, 36%)" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
          01:24
        </text>
      </svg>
    );
  }

  // Default: monochrome document / receipt / contract wireframe
  return (
    <svg
      viewBox="0 0 400 300"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('w-full h-full select-none', className)}
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="400" height="300" fill="hsl(0, 0%, 96%)" />
      <rect x="64" y="18" width="272" height="264" rx="6" fill="hsl(0, 0%, 100%)" stroke="hsl(240, 6%, 10%)" strokeWidth="1.4" />
      <rect x="64" y="18" width="272" height="6" fill="hsl(240, 6%, 8%)" />
      <text x="84" y="50" fill="hsl(240, 6%, 8%)" fontSize="12" fontWeight="700" fontFamily="JetBrains Mono, monospace">
        {kind === 'contract' ? 'CONTRACT · 电子合同' : kind === 'ticket' ? 'TICKET · 电子票务' : 'RECEIPT · 结算凭证'}
      </text>
      <line x1="84" y1="64" x2="316" y2="64" stroke="hsl(240, 5%, 86%)" strokeDasharray="3 3" />

      <rect x="84" y="82" width="146" height="8" rx="2" fill="hsl(240, 5%, 82%)" />
      <rect x="260" y="82" width="56" height="8" rx="2" fill="hsl(240, 5%, 64%)" />
      <rect x="84" y="102" width="174" height="8" rx="2" fill="hsl(240, 5%, 88%)" />
      <rect x="272" y="102" width="44" height="8" rx="2" fill="hsl(240, 5%, 74%)" />

      <rect x="84" y="132" width="232" height="58" rx="4" fill="hsl(0, 0%, 97%)" stroke="hsl(240, 6%, 14%)" strokeWidth="1" />
      <text x="98" y="154" fill="hsl(240, 4%, 42%)" fontSize="10.5" fontFamily="JetBrains Mono, monospace">
        VERIFIED ARCHIVE RECORD
      </text>
      <text x="98" y="176" fill="hsl(240, 6%, 8%)" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">
        SHA-256 · SEALED
      </text>

      {/* Monochrome Barcode */}
      <g fill="hsl(240, 6%, 10%)">
        {[88, 96, 102, 110, 118, 126, 132, 142, 150, 158, 168, 176, 184, 194, 202, 210, 220, 228, 236, 246, 254, 262, 272, 280, 288, 298, 306].map(
          (x, i) => (
            <rect key={x} x={x} y="216" width={i % 3 === 0 ? 3.5 : 1.8} height="34" />
          ),
        )}
      </g>
    </svg>
  );
}
