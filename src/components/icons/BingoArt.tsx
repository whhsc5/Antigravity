import React from 'react';
import type { BingoItemId } from '../../types/game';

interface BingoArtProps {
  itemId: BingoItemId;
  colored: boolean;
  className?: string;
}

const STROKE = '#1E1B18';

function KawaiiFace({
  cx,
  cy,
  scale = 1,
  withBlush = true,
}: {
  cx: number;
  cy: number;
  scale?: number;
  withBlush?: boolean;
}) {
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      {withBlush && (
        <>
          <ellipse className="k-cheek" cx="-11.5" cy="3.2" rx="3.8" ry="2.4" />
          <ellipse className="k-cheek" cx="11.5" cy="3.2" rx="3.8" ry="2.4" />
        </>
      )}
      <circle className="k-eye" cx="-6.5" cy="-1" r="2.5" />
      <circle className="k-eye" cx="6.5" cy="-1" r="2.5" />
      <circle className="k-eye-dot" cx="-7.3" cy="-1.9" r="0.85" />
      <circle className="k-eye-dot" cx="5.7" cy="-1.9" r="0.85" />
      <path
        d="M -3.2 1.8 Q 0 5.4 3.2 1.8"
        fill="none"
        stroke={STROKE}
        strokeWidth="2.3"
        strokeLinecap="round"
      />
    </g>
  );
}

function Sparkle({
  x,
  y,
  r = 4.5,
  tone = 'sp-gold',
}: {
  x: number;
  y: number;
  r?: number;
  tone?: string;
}) {
  return (
    <path
      className={`k-sparkle ${tone}`}
      d={`M ${x} ${y - r} V ${y + r} M ${x - r} ${y} H ${x + r}`}
      fill="none"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
  );
}

export const BingoArt: React.FC<BingoArtProps> = React.memo(({ itemId, colored, className = '' }) => {
  const renderArtwork = () => {
    switch (itemId) {
      case 'free':
        return (
          <g>
            <Sparkle x={18} y={24} r={5} tone="sp-red" />
            <Sparkle x={82} y={24} r={5} tone="sp-green" />
            <Sparkle x={20} y={80} r={4} tone="sp-blue" />
            <Sparkle x={80} y={80} r={4} tone="sp-orange" />
            <path
              className="c-gold"
              d="M50 13 L61 36 L86 39.5 L67.5 57 L72 82 L50 70 L28 82 L32.5 57 L14 39.5 L39 36 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <KawaiiFace cx={50} cy={52} scale={1.08} />
          </g>
        );

      case 'star':
        return (
          <g>
            <Sparkle x={17} y={22} r={4.5} tone="sp-gold" />
            <Sparkle x={83} y={25} r={4.5} tone="sp-pink" />
            <Sparkle x={18} y={78} r={3.8} tone="sp-blue" />
            <Sparkle x={81} y={77} r={3.8} tone="sp-gold" />
            <path
              className="c-gold"
              d="M50 14 L60.5 36.5 L85 40 L67 57.5 L71.5 82 L50 70 L28.5 82 L33 57.5 L15 40 L39.5 36.5 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            <KawaiiFace cx={50} cy={53} scale={1.05} />
          </g>
        );

      case 'snowman':
        return (
          <g>
            <Sparkle x={17} y={25} r={4.5} tone="sp-blue" />
            {/* Stick arms */}
            <path
              d="M31 62 L15 53 M21 56 L17 48 M69 62 L85 53 M79 56 L83 48"
              fill="none"
              stroke={STROKE}
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Belly */}
            <ellipse
              className="c-snow"
              cx="50"
              cy="73"
              rx="20"
              ry="17"
              stroke={STROKE}
              strokeWidth="3.2"
            />
            {/* Buttons */}
            <circle className="c-red" cx="50" cy="69" r="3" stroke={STROKE} strokeWidth="2.3" />
            <circle className="c-green" cx="50" cy="79" r="3" stroke={STROKE} strokeWidth="2.3" />
            {/* Head */}
            <circle
              className="c-snow"
              cx="50"
              cy="44"
              r="16.5"
              stroke={STROKE}
              strokeWidth="3.2"
            />
            {/* Scarf */}
            <path
              className="c-red"
              d="M35 55 Q50 61 65 55 L64 62 Q50 67 36 62 Z"
              stroke={STROKE}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              className="c-red"
              d="M58 58 L66 71 L58 72 L53 60 Z"
              stroke={STROKE}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Top hat */}
            <rect
              className="c-navy"
              x="36"
              y="13"
              width="28"
              height="16"
              rx="4"
              stroke={STROKE}
              strokeWidth="3.2"
            />
            <rect
              className="c-red"
              x="36"
              y="22"
              width="28"
              height="5.5"
              stroke={STROKE}
              strokeWidth="2.6"
            />
            <rect
              className="c-navy"
              x="29"
              y="27"
              width="42"
              height="5.5"
              rx="2.75"
              stroke={STROKE}
              strokeWidth="3"
            />
            {/* Kawaii face + carrot nose */}
            <KawaiiFace cx={50} cy={45} scale={0.86} />
            <path
              className="c-orange"
              d="M50 43.5 L57 45.5 L50 47.5 Z"
              stroke={STROKE}
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </g>
        );

      case 'scarf':
        return (
          <g>
            <Sparkle x={23} y={71} r={4.5} tone="sp-red" />
            {/* Hanging tail */}
            <path
              className="c-red"
              d="M52 46 L72 78 L58 84 L41 51 Z"
              stroke={STROKE}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {/* Stripe on tail */}
            <path
              className="c-gold"
              d="M53 68 L65 63 L69 70 L56 76 Z"
              stroke={STROKE}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            {/* Fringe */}
            <path
              d="M59 84 L55 91 M64 82 L61 90 M69 80 L67 88 M72 78 L72 86"
              fill="none"
              stroke={STROKE}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            {/* Main wrapped band */}
            <rect
              className="c-red"
              x="16"
              y="23"
              width="68"
              height="27"
              rx="12"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            {/* Left & right cozy stripes */}
            <rect
              className="c-green"
              x="27"
              y="23"
              width="8"
              height="27"
              stroke={STROKE}
              strokeWidth="2.8"
            />
            <rect
              className="c-green"
              x="65"
              y="23"
              width="8"
              height="27"
              stroke={STROKE}
              strokeWidth="2.8"
            />
            <KawaiiFace cx={50} cy={36.5} scale={0.85} />
          </g>
        );

      case 'penguin':
        return (
          <g>
            {/* Earmuff band */}
            <path
              d="M23 50 C23 15 77 15 77 50"
              fill="none"
              stroke={STROKE}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {/* Earmuffs */}
            <ellipse
              className="c-red"
              cx="21"
              cy="52"
              rx="8"
              ry="12"
              stroke={STROKE}
              strokeWidth="3.2"
            />
            <ellipse
              className="c-red"
              cx="79"
              cy="52"
              rx="8"
              ry="12"
              stroke={STROKE}
              strokeWidth="3.2"
            />
            {/* Feet */}
            <ellipse
              className="c-orange"
              cx="38"
              cy="86"
              rx="9"
              ry="4.5"
              stroke={STROKE}
              strokeWidth="3"
            />
            <ellipse
              className="c-orange"
              cx="62"
              cy="86"
              rx="9"
              ry="4.5"
              stroke={STROKE}
              strokeWidth="3"
            />
            {/* Body */}
            <path
              className="c-navy"
              d="M25 56 C25 27 36 22 50 22 C64 22 75 27 75 56 C75 77 66 86 50 86 C34 86 25 77 25 56 Z"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            {/* White heart belly/face */}
            <path
              className="c-snow"
              d="M50 38 C44 30 33 34 33 48 C33 67 40 80 50 80 C60 80 67 67 67 48 C67 34 56 30 50 38 Z"
              stroke={STROKE}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {/* Eyes & cheeks */}
            <circle className="k-eye" cx="41.5" cy="48" r="2.6" />
            <circle className="k-eye" cx="58.5" cy="48" r="2.6" />
            <circle className="k-eye-dot" cx="40.7" cy="47.2" r="0.9" />
            <circle className="k-eye-dot" cx="57.7" cy="47.2" r="0.9" />
            <ellipse className="k-cheek" cx="37" cy="54" rx="3.4" ry="2.2" />
            <ellipse className="k-cheek" cx="63" cy="54" rx="3.4" ry="2.2" />
            {/* Beak */}
            <path
              className="c-orange"
              d="M45.5 51 Q50 49 54.5 51 L50 57.5 Z"
              stroke={STROKE}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {/* Bow tie */}
            <path
              className="c-red"
              d="M50 67 L40 62 L40 72 Z M50 67 L60 62 L60 72 Z"
              stroke={STROKE}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <circle className="c-gold" cx="50" cy="67" r="3.2" stroke={STROKE} strokeWidth="2.5" />
          </g>
        );

      case 'christmas-tree':
        return (
          <g>
            <Sparkle x={20} y={28} r={4} tone="sp-gold" />
            <Sparkle x={80} y={32} r={4} tone="sp-red" />
            {/* Trunk */}
            <rect
              className="c-brown"
              x="43"
              y="77"
              width="14"
              height="12"
              rx="3"
              stroke={STROKE}
              strokeWidth="3.2"
            />
            {/* Tree 3 tiers */}
            <path
              className="c-green"
              d="M50 24 L65 44 L58 44 L73 61 L64 61 L82 79 Q50 83 18 79 L36 61 L27 61 L42 44 L35 44 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            {/* Top star */}
            <path
              className="c-gold"
              d="M50 10 L53 17 L61 18 L55 23 L56.5 30 L50 26.5 L43.5 30 L45 23 L39 18 L47 17 Z"
              stroke={STROKE}
              strokeWidth="2.7"
              strokeLinejoin="round"
            />
            {/* Ornaments */}
            <circle className="c-red" cx="44" cy="44" r="3.6" stroke={STROKE} strokeWidth="2.4" />
            <circle className="c-gold" cx="57" cy="48" r="3.6" stroke={STROKE} strokeWidth="2.4" />
            <circle className="c-blue" cx="35" cy="68" r="3.6" stroke={STROKE} strokeWidth="2.4" />
            <circle className="c-red" cx="66" cy="68" r="3.6" stroke={STROKE} strokeWidth="2.4" />
            <KawaiiFace cx={50} cy={66} scale={0.84} />
          </g>
        );

      case 'holly':
        return (
          <g>
            <Sparkle x={50} y={20} r={4.8} tone="sp-gold" />
            {/* Left holly leaf */}
            <path
              className="c-green"
              d="M46 58 C32 54 20 38 16 20 C26 25 32 23 36 31 C42 29 46 35 48 47 Z"
              stroke={STROKE}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path d="M44 52 L24 28" stroke={STROKE} strokeWidth="2.3" strokeLinecap="round" />
            {/* Right holly leaf */}
            <path
              className="c-green"
              d="M54 58 C68 54 80 38 84 20 C74 25 68 23 64 31 C58 29 54 35 52 47 Z"
              stroke={STROKE}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path d="M56 52 L76 28" stroke={STROKE} strokeWidth="2.3" strokeLinecap="round" />
            {/* Side berries */}
            <circle className="c-red" cx="35" cy="60" r="10.5" stroke={STROKE} strokeWidth="3.2" />
            <circle className="c-red" cx="65" cy="60" r="10.5" stroke={STROKE} strokeWidth="3.2" />
            {/* Front smiling berry */}
            <circle className="c-red" cx="50" cy="70" r="15" stroke={STROKE} strokeWidth="3.3" />
            <KawaiiFace cx={50} cy={71} scale={0.86} />
          </g>
        );

      case 'elf':
        return (
          <g>
            {/* Ears */}
            <path
              className="c-peach"
              d="M25 54 L12 49 L22 65 Z"
              stroke={STROKE}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path
              className="c-peach"
              d="M75 54 L88 49 L78 65 Z"
              stroke={STROKE}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {/* Scalloped collar */}
            <path
              className="c-red"
              d="M31 74 L40 86 L50 77 L60 86 L69 74 Z"
              stroke={STROKE}
              strokeWidth="3.1"
              strokeLinejoin="round"
            />
            {/* Head */}
            <ellipse
              className="c-peach"
              cx="50"
              cy="59"
              rx="25"
              ry="20"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            {/* Pointy elf hat */}
            <path
              className="c-green"
              d="M24 47 C24 22 46 14 75 21 C68 28 70 36 76 47 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            {/* Pom pom */}
            <circle className="c-gold" cx="78" cy="23" r="7" stroke={STROKE} strokeWidth="3.1" />
            {/* Hat jagged trim */}
            <path
              className="c-red"
              d="M21 48 Q50 42 79 48 L75 56 L63 50 L50 57 L37 50 L25 56 Z"
              stroke={STROKE}
              strokeWidth="3.1"
              strokeLinejoin="round"
            />
            <KawaiiFace cx={50} cy={65} scale={0.95} />
          </g>
        );

      case 'ribbon-bow':
        return (
          <g>
            <Sparkle x={16} y={24} r={4} tone="sp-pink" />
            <Sparkle x={84} y={24} r={4} tone="sp-gold" />
            <Sparkle x={50} y={85} r={4} tone="sp-red" />
            {/* Ribbon tails */}
            <path
              className="c-red"
              d="M44 55 L26 79 L38 76 L46 82 L50 58 Z"
              stroke={STROKE}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path
              className="c-red"
              d="M56 55 L74 79 L62 76 L54 82 L50 58 Z"
              stroke={STROKE}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {/* Left loop */}
            <path
              className="c-red"
              d="M46 46 C30 22 12 24 15 47 C17 61 34 62 46 52 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            <path
              d="M38 48 C30 43 24 44 22 47"
              fill="none"
              stroke={STROKE}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {/* Right loop */}
            <path
              className="c-red"
              d="M54 46 C70 22 88 24 85 47 C83 61 66 62 54 52 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            <path
              d="M62 48 C70 43 76 44 78 47"
              fill="none"
              stroke={STROKE}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {/* Center knot with cute face */}
            <rect
              className="c-pink"
              x="38"
              y="36"
              width="24"
              height="24"
              rx="11"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            <KawaiiFace cx={50} cy={48.5} scale={0.72} />
          </g>
        );

      case 'mitten':
        return (
          <g>
            <Sparkle x={80} y={24} r={4.5} tone="sp-gold" />
            {/* Main mitten body + thumb */}
            <path
              className="c-red"
              d="M35 72 L35 62 L23 56 C16 52 17 41 25 39 C30 38 34 41 36 45 L36 33 C36 18 47 13 56 13 C68 13 76 23 76 37 L76 72 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            {/* Fluffy cuff */}
            <rect
              className="c-snow"
              x="31"
              y="70"
              width="49"
              height="16"
              rx="7"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            <path
              d="M33 78 H78"
              fill="none"
              stroke={STROKE}
              strokeWidth="2.5"
              strokeDasharray="4 5"
              strokeLinecap="round"
            />
            <KawaiiFace cx={56} cy={49} scale={0.95} />
          </g>
        );

      case 'christmas-lights':
        return (
          <g>
            {/* Hanging wire */}
            <path
              d="M10 24 Q50 40 90 24"
              fill="none"
              stroke={STROKE}
              strokeWidth="3.4"
              strokeLinecap="round"
            />
            {/* Left bulb */}
            <g transform="translate(24, 32) rotate(10)">
              <rect
                className="c-green"
                x="-6"
                y="0"
                width="12"
                height="9"
                rx="2.5"
                stroke={STROKE}
                strokeWidth="2.8"
              />
              <path
                className="c-red"
                d="M-8 9 C-13 21 -10 38 0 38 C10 38 13 21 8 9 Z"
                stroke={STROKE}
                strokeWidth="3"
              />
              <KawaiiFace cx={0} cy={24} scale={0.56} />
            </g>
            {/* Center bulb */}
            <g transform="translate(50, 35)">
              <rect
                className="c-green"
                x="-6"
                y="0"
                width="12"
                height="9"
                rx="2.5"
                stroke={STROKE}
                strokeWidth="2.8"
              />
              <path
                className="c-gold"
                d="M-8 9 C-13 22 -10 40 0 40 C10 40 13 22 8 9 Z"
                stroke={STROKE}
                strokeWidth="3"
              />
              <KawaiiFace cx={0} cy={25} scale={0.58} />
            </g>
            {/* Right bulb */}
            <g transform="translate(76, 32) rotate(-10)">
              <rect
                className="c-green"
                x="-6"
                y="0"
                width="12"
                height="9"
                rx="2.5"
                stroke={STROKE}
                strokeWidth="2.8"
              />
              <path
                className="c-blue"
                d="M-8 9 C-13 21 -10 38 0 38 C10 38 13 21 8 9 Z"
                stroke={STROKE}
                strokeWidth="3"
              />
              <KawaiiFace cx={0} cy={24} scale={0.56} />
            </g>
          </g>
        );

      case 'candy-cane':
        return (
          <g>
            <Sparkle x={75} y={65} r={4.8} tone="sp-red" />
            {/* Candy cane outline */}
            <path
              className="c-snow"
              d="M36 86 L36 37 C36 22 46 14 58 14 C71 14 78 23 78 35 C78 40 73 43 68 42 C64 41 62 37 62 34 C62 29 59 27 56 27 C52 27 50 30 50 37 L50 86 C50 90 36 90 36 86 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            {/* Stripes */}
            <path
              className="c-red"
              d="M36 42 L50 34 L50 44 L36 52 Z"
              stroke={STROKE}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              className="c-red"
              d="M36 62 L50 54 L50 64 L36 72 Z"
              stroke={STROKE}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              className="c-red"
              d="M36 79 L50 72 L50 81 L36 87 Z"
              stroke={STROKE}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              className="c-red"
              d="M55 15 L63 29 L72 23 L64 14 Z"
              stroke={STROKE}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {/* Cute green bow on stem */}
            <path
              className="c-green"
              d="M42 56 L24 47 L26 63 Z M44 56 L62 47 L60 63 Z"
              stroke={STROKE}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <circle className="c-green" cx="43" cy="56" r="8.5" stroke={STROKE} strokeWidth="2.8" />
            <KawaiiFace cx={43} cy={56.5} scale={0.5} />
          </g>
        );

      case 'ornament':
        return (
          <g>
            <Sparkle x={81} y={36} r={4.8} tone="sp-gold" />
            {/* Top loop */}
            <circle
              cx="50"
              cy="17"
              r="5.5"
              fill="none"
              stroke={STROKE}
              strokeWidth="3.2"
            />
            {/* Metal cap */}
            <rect
              className="c-gold"
              x="41"
              y="22"
              width="18"
              height="10"
              rx="3"
              stroke={STROKE}
              strokeWidth="3.2"
            />
            {/* Bauble sphere */}
            <circle
              className="c-purple"
              cx="50"
              cy="59"
              r="29"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            {/* Decorative band */}
            <path
              className="c-gold"
              d="M22.5 50 Q36 44 50 50 Q64 56 77.5 50 L77.5 68 Q64 74 50 68 Q36 62 22.5 68 Z"
              stroke={STROKE}
              strokeWidth="2.8"
            />
            <KawaiiFace cx={50} cy={59.5} scale={1} />
          </g>
        );

      case 'candle':
        return (
          <g>
            <Sparkle x={23} y={29} r={4.5} tone="sp-gold" />
            <Sparkle x={77} y={29} r={4.5} tone="sp-orange" />
            {/* Flame */}
            <path
              className="c-gold"
              d="M50 12 C58 22 60 30 50 36 C40 30 42 22 50 12 Z"
              stroke={STROKE}
              strokeWidth="3.1"
              strokeLinejoin="round"
            />
            <path
              className="c-orange"
              d="M50 22 C53 27 54 31 50 34 C46 31 47 27 50 22 Z"
            />
            {/* Saucer */}
            <ellipse
              className="c-gold"
              cx="50"
              cy="83"
              rx="31"
              ry="7"
              stroke={STROKE}
              strokeWidth="3.2"
            />
            {/* Pillar */}
            <rect
              className="c-cream"
              x="31"
              y="39"
              width="38"
              height="43"
              rx="7"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            {/* Wax drip */}
            <path
              className="c-red"
              d="M31 44 C31 39 36 39 40 39 L60 39 C65 39 69 39 69 44 L69 50 C64 54 61 45 56 50 C52 54 47 46 42 52 C37 56 35 48 31 50 Z"
              stroke={STROKE}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <KawaiiFace cx={50} cy={66} scale={0.95} />
          </g>
        );

      case 'gingerbread-man':
        return (
          <g>
            {/* Body & limbs silhouette (cute rounded kawaii shape!) */}
            <path
              className="c-ginger"
              d="M50 14 C62 14 68 23 67 34 C66 39 64 42 61 44 L79 44 C85 44 88 50 85 55 C83 58 78 58 73 58 L65 58 L68 79 C69 85 64 89 58 89 C53 89 51 84 50 78 C49 84 47 89 42 89 C36 89 31 85 32 79 L35 58 L27 58 C22 58 17 58 15 55 C12 50 15 44 21 44 L39 44 C36 42 34 39 33 34 C32 23 38 14 50 14 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            {/* White icing cuff waves */}
            <path
              d="M21 45 Q24 51 21 57 M79 45 Q76 51 79 57 M35 79 Q42 76 48 80 M52 80 Q58 76 65 79"
              fill="none"
              stroke={STROKE}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            {/* Red bow tie */}
            <path
              className="c-red"
              d="M50 47 L39 42 L39 52 Z M50 47 L61 42 L61 52 Z"
              stroke={STROKE}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <circle className="c-red" cx="50" cy="47" r="3.2" stroke={STROKE} strokeWidth="2.4" />
            {/* Icing buttons */}
            <circle className="c-snow" cx="50" cy="59" r="3.2" stroke={STROKE} strokeWidth="2.4" />
            <circle className="c-snow" cx="50" cy="69" r="3.2" stroke={STROKE} strokeWidth="2.4" />
            <KawaiiFace cx={50} cy={31} scale={0.86} />
          </g>
        );

      case 'angel':
        return (
          <g>
            {/* Halo */}
            <ellipse
              className="c-gold"
              cx="50"
              cy="15"
              rx="15"
              ry="4.2"
              stroke={STROKE}
              strokeWidth="3"
            />
            {/* Wings */}
            <path
              className="c-ice"
              d="M36 53 C18 42 12 54 17 67 C21 75 31 74 37 68 Z"
              stroke={STROKE}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path
              className="c-ice"
              d="M64 53 C82 42 88 54 83 67 C79 75 69 74 63 68 Z"
              stroke={STROKE}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {/* Robe */}
            <path
              className="c-cream"
              d="M36 52 L28 84 Q50 90 72 84 L64 52 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            {/* Star on robe */}
            <path
              className="c-gold"
              d="M50 61 L52.5 67 L59 68 L54 72.5 L55.5 79 L50 75.5 L44.5 79 L46 72.5 L41 68 L47.5 67 Z"
              stroke={STROKE}
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            {/* Head */}
            <circle
              className="c-peach"
              cx="50"
              cy="38"
              r="16"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            {/* Bangs */}
            <path
              className="c-gold"
              d="M34 36 C36 22 64 22 66 36 C60 31 53 30 50 32 C47 30 40 31 34 36 Z"
              stroke={STROKE}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <KawaiiFace cx={50} cy={41} scale={0.82} />
          </g>
        );

      case 'sleigh':
        return (
          <g>
            <Sparkle x={22} y={28} r={4.5} tone="sp-gold" />
            {/* Gift bag peeking */}
            <rect
              className="c-green"
              x="40"
              y="26"
              width="20"
              height="18"
              rx="4"
              stroke={STROKE}
              strokeWidth="3"
            />
            <path d="M50 26 V44" stroke={STROKE} strokeWidth="2.6" />
            {/* Runner */}
            <path
              d="M14 74 C14 82 22 83 28 83 L74 83 C84 83 88 76 85 70"
              fill="none"
              stroke={STROKE}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M33 74 V83 M65 74 V83"
              fill="none"
              stroke={STROKE}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* Sleigh body */}
            <path
              className="c-red"
              d="M21 36 C25 36 29 39 30 45 L66 45 C68 38 74 34 80 35 C78 55 75 74 63 74 L33 74 C23 74 19 60 21 36 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            {/* Gold trim stripe */}
            <path
              className="c-gold"
              d="M22 45 H78"
              fill="none"
              stroke={STROKE}
              strokeWidth="2.8"
            />
            <KawaiiFace cx={49} cy={60} scale={0.95} />
          </g>
        );

      case 'present':
        return (
          <g>
            <Sparkle x={16} y={31} r={4.5} tone="sp-gold" />
            <Sparkle x={84} y={31} r={4.5} tone="sp-pink" />
            {/* Bow on top */}
            <path
              className="c-red"
              d="M50 32 C38 14 25 18 29 29 C32 34 42 34 50 32 Z"
              stroke={STROKE}
              strokeWidth="3.1"
              strokeLinejoin="round"
            />
            <path
              className="c-red"
              d="M50 32 C62 14 75 18 71 29 C68 34 58 34 50 32 Z"
              stroke={STROKE}
              strokeWidth="3.1"
              strokeLinejoin="round"
            />
            {/* Box body */}
            <rect
              className="c-blue"
              x="23"
              y="44"
              width="54"
              height="40"
              rx="6"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            {/* Lid */}
            <rect
              className="c-blue"
              x="19"
              y="32"
              width="62"
              height="14"
              rx="5"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            {/* Vertical ribbon */}
            <rect
              className="c-red"
              x="44"
              y="32"
              width="12"
              height="52"
              stroke={STROKE}
              strokeWidth="3"
            />
            {/* Cute face on right panel */}
            <KawaiiFace cx={66.5} cy={66} scale={0.62} />
          </g>
        );

      case 'ice-skate':
        return (
          <g>
            <Sparkle x={75} y={30} r={4.8} tone="sp-blue" />
            {/* Blade */}
            <path
              d="M16 84 L79 84 C85 84 87 79 84 75"
              fill="none"
              stroke={STROKE}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M32 74 V84 M65 74 V84"
              fill="none"
              stroke={STROKE}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* Skate boot */}
            <path
              className="c-ice"
              d="M26 20 L53 20 L53 48 C62 50 78 52 80 64 C81 71 75 75 67 75 L27 75 C23 75 21 71 21 67 L23 24 C23 21 24 20 26 20 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            {/* Cozy top cuff */}
            <rect
              className="c-snow"
              x="23"
              y="17"
              width="32"
              height="9"
              rx="4.5"
              stroke={STROKE}
              strokeWidth="3"
            />
            {/* Laces */}
            <path
              d="M44 33 H53 M44 40 H53 M44 47 H53"
              fill="none"
              stroke={STROKE}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <KawaiiFace cx={56} cy={63} scale={0.8} />
          </g>
        );

      case 'wreath':
        return (
          <g>
            <Sparkle x={17} y={27} r={4.5} tone="sp-gold" />
            {/* Outer green ring */}
            <circle
              className="c-green"
              cx="50"
              cy="47"
              r="30"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            {/* Inner hole */}
            <circle
              className="c-hole"
              cx="50"
              cy="47"
              r="14"
              stroke={STROKE}
              strokeWidth="3.2"
            />
            {/* Berries / ornaments */}
            <circle className="c-red" cx="50" cy="24" r="4" stroke={STROKE} strokeWidth="2.4" />
            <circle className="c-gold" cx="31" cy="34" r="3.8" stroke={STROKE} strokeWidth="2.4" />
            <circle className="c-gold" cx="69" cy="34" r="3.8" stroke={STROKE} strokeWidth="2.4" />
            <circle className="c-red" cx="29" cy="56" r="3.8" stroke={STROKE} strokeWidth="2.4" />
            <circle className="c-red" cx="71" cy="56" r="3.8" stroke={STROKE} strokeWidth="2.4" />
            {/* Bottom bow */}
            <path
              className="c-red"
              d="M45 75 L34 89 L45 84 Z M55 75 L66 89 L55 84 Z"
              stroke={STROKE}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              className="c-red"
              d="M48 72 C34 62 27 72 34 79 C39 83 45 79 48 75 Z"
              stroke={STROKE}
              strokeWidth="2.9"
              strokeLinejoin="round"
            />
            <path
              className="c-red"
              d="M52 72 C66 62 73 72 66 79 C61 83 55 79 52 75 Z"
              stroke={STROKE}
              strokeWidth="2.9"
              strokeLinejoin="round"
            />
            <circle className="c-pink" cx="50" cy="73" r="9" stroke={STROKE} strokeWidth="2.9" />
            <KawaiiFace cx={50} cy={73.5} scale={0.54} />
          </g>
        );

      case 'lantern':
        return (
          <g>
            <Sparkle x={15} y={50} r={4.5} tone="sp-gold" />
            <Sparkle x={85} y={50} r={4.5} tone="sp-gold" />
            {/* Hanging ring */}
            <circle cx="50" cy="17" r="6" fill="none" stroke={STROKE} strokeWidth="3.2" />
            {/* Domed cap */}
            <path
              className="c-red"
              d="M28 34 C30 22 70 22 72 34 Z"
              stroke={STROKE}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            {/* Glass chamber */}
            <rect
              className="c-cream"
              x="28"
              y="34"
              width="44"
              height="44"
              rx="4"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            {/* Glowing flame inside */}
            <path
              className="c-gold"
              d="M50 42 C60 53 61 67 50 71 C39 67 40 53 50 42 Z"
              stroke={STROKE}
              strokeWidth="2.9"
              strokeLinejoin="round"
            />
            {/* Base */}
            <rect
              className="c-red"
              x="23"
              y="78"
              width="54"
              height="9"
              rx="4.5"
              stroke={STROKE}
              strokeWidth="3.2"
            />
            <KawaiiFace cx={50} cy={63} scale={0.68} />
          </g>
        );

      case 'fireplace':
        return (
          <g>
            <Sparkle x={50} y={14} r={4.2} tone="sp-orange" />
            {/* Chimney brick frame */}
            <rect
              className="c-brick"
              x="19"
              y="32"
              width="62"
              height="52"
              rx="4"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            {/* Mantel shelf */}
            <rect
              className="c-wood"
              x="13"
              y="22"
              width="74"
              height="12"
              rx="4"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            {/* Brick lines */}
            <path
              d="M20 46 H33 M67 46 H80 M20 62 H33 M67 62 H80 M26 34 V46 M73 46 V62"
              fill="none"
              stroke={STROKE}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            {/* Arch opening */}
            <path
              className="c-navy"
              d="M33 84 L33 56 C33 44 67 44 67 56 L67 84 Z"
              stroke={STROKE}
              strokeWidth="3.2"
            />
            {/* Cheerful fire flame */}
            <path
              className="c-orange"
              d="M50 51 C57 60 63 66 60 77 C58 83 42 83 40 77 C37 67 43 60 50 51 Z"
              stroke={STROKE}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <KawaiiFace cx={50} cy={72} scale={0.68} />
          </g>
        );

      case 'sled':
        return (
          <g>
            <Sparkle x={23} y={24} r={4.5} tone="sp-blue" />
            {/* Curved metal runners */}
            <path
              d="M15 62 C11 70 16 79 26 76 L80 59 C87 57 89 51 86 45"
              fill="none"
              stroke={STROKE}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M36 62 L39 71 M66 52 L69 61"
              fill="none"
              stroke={STROKE}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* Wooden sled deck */}
            <g transform="rotate(-18 52 46)">
              <rect
                className="c-wood"
                x="23"
                y="31"
                width="58"
                height="26"
                rx="6"
                stroke={STROKE}
                strokeWidth="3.3"
              />
              <path
                d="M37 31 V57 M67 31 V57"
                fill="none"
                stroke={STROKE}
                strokeWidth="2.5"
              />
              <KawaiiFace cx={52} cy={45} scale={0.82} />
            </g>
          </g>
        );

      case 'bell':
        return (
          <g>
            <Sparkle x={17} y={50} r={4.5} tone="sp-gold" />
            <Sparkle x={83} y={50} r={4.5} tone="sp-gold" />
            {/* Clapper */}
            <circle className="c-orange" cx="50" cy="79" r="7.5" stroke={STROKE} strokeWidth="3.2" />
            {/* Bell dome */}
            <path
              className="c-gold"
              d="M50 28 C33 28 27 42 26 59 L18 71 C16 74 19 77 24 77 L76 77 C81 77 84 74 82 71 L74 59 C73 42 67 28 50 28 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            {/* Festive bow on top */}
            <path
              className="c-red"
              d="M48 25 C37 13 28 19 33 27 C37 31 44 29 48 26 Z"
              stroke={STROKE}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              className="c-red"
              d="M52 25 C63 13 72 19 67 27 C63 31 56 29 52 26 Z"
              stroke={STROKE}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <circle className="c-red" cx="50" cy="25" r="4.5" stroke={STROKE} strokeWidth="2.8" />
            <KawaiiFace cx={50} cy={58} scale={0.98} />
          </g>
        );

      case 'reindeer':
        return (
          <g>
            {/* Antlers */}
            <path
              d="M36 33 L27 14 M30 22 L20 20 M33 26 L41 18"
              fill="none"
              stroke={STROKE}
              strokeWidth="3.4"
              strokeLinecap="round"
            />
            <path
              d="M64 33 L73 14 M70 22 L80 20 M67 26 L59 18"
              fill="none"
              stroke={STROKE}
              strokeWidth="3.4"
              strokeLinecap="round"
            />
            {/* Ears */}
            <ellipse
              className="c-brown"
              cx="23"
              cy="43"
              rx="10"
              ry="6"
              transform="rotate(-18 23 43)"
              stroke={STROKE}
              strokeWidth="3.2"
            />
            <ellipse
              className="c-brown"
              cx="77"
              cy="43"
              rx="10"
              ry="6"
              transform="rotate(18 77 43)"
              stroke={STROKE}
              strokeWidth="3.2"
            />
            {/* Collar bow */}
            <path
              className="c-red"
              d="M50 82 L39 77 L39 87 Z M50 82 L61 77 L61 87 Z"
              stroke={STROKE}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            {/* Head */}
            <ellipse
              className="c-brown"
              cx="50"
              cy="56"
              rx="25"
              ry="23"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            {/* Snout patch */}
            <ellipse
              className="c-cream"
              cx="50"
              cy="64"
              rx="13.5"
              ry="10"
              stroke={STROKE}
              strokeWidth="2.6"
            />
            {/* Eyes & blush */}
            <circle className="k-eye" cx="39" cy="50" r="2.7" />
            <circle className="k-eye" cx="61" cy="50" r="2.7" />
            <circle className="k-eye-dot" cx="38.2" cy="49.2" r="0.9" />
            <circle className="k-eye-dot" cx="60.2" cy="49.2" r="0.9" />
            <ellipse className="k-cheek" cx="33" cy="56" rx="3.8" ry="2.4" />
            <ellipse className="k-cheek" cx="67" cy="56" rx="3.8" ry="2.4" />
            {/* Shiny red Rudolph nose */}
            <circle className="c-red" cx="50" cy="60" r="5.5" stroke={STROKE} strokeWidth="2.8" />
            <path
              d="M46 68 Q50 72 54 68"
              fill="none"
              stroke={STROKE}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>
        );

      case 'santa-hat':
        return (
          <g>
            <Sparkle x={20} y={32} r={4.5} tone="sp-gold" />
            {/* Red drooping cap */}
            <path
              className="c-red"
              d="M22 60 C22 25 46 16 66 26 C77 32 82 40 79 48 C70 43 68 48 70 60 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            {/* Fluffy pom-pom */}
            <circle className="c-snow" cx="80" cy="47" r="9.5" stroke={STROKE} strokeWidth="3.2" />
            {/* Fluffy white trim cuff */}
            <rect
              className="c-snow"
              x="16"
              y="58"
              width="60"
              height="22"
              rx="11"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            <KawaiiFace cx={46} cy={69} scale={0.95} />
          </g>
        );

      case 'snowflake':
        return (
          <g>
            <Sparkle x={17} y={20} r={4} tone="sp-blue" />
            <Sparkle x={83} y={80} r={4} tone="sp-blue" />
            {/* 6 symmetric snowflake arms */}
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <g key={deg} transform={`rotate(${deg} 50 50)`}>
                <path
                  d="M50 36 V14 M43 22 L50 28 L57 22"
                  fill="none"
                  stroke={STROKE}
                  strokeWidth="3.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle className="c-ice" cx="50" cy="14" r="3.4" stroke={STROKE} strokeWidth="2.4" />
              </g>
            ))}
            {/* Cute center */}
            <circle
              className="c-ice"
              cx="50"
              cy="50"
              r="18"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            <KawaiiFace cx={50} cy={50.5} scale={0.84} />
          </g>
        );

      case 'snow-globe':
        return (
          <g>
            {/* Glass dome */}
            <circle
              className="c-ice"
              cx="50"
              cy="47"
              r="32"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            {/* Snow dots */}
            <circle className="c-snow" cx="31" cy="34" r="2.6" stroke={STROKE} strokeWidth="1.8" />
            <circle className="c-snow" cx="69" cy="35" r="2.6" stroke={STROKE} strokeWidth="1.8" />
            <circle className="c-snow" cx="27" cy="52" r="2.2" stroke={STROKE} strokeWidth="1.8" />
            <circle className="c-snow" cx="73" cy="51" r="2.2" stroke={STROKE} strokeWidth="1.8" />
            <circle className="c-snow" cx="42" cy="24" r="2" stroke={STROKE} strokeWidth="1.6" />
            {/* Tiny tree inside */}
            <path
              className="c-green"
              d="M50 28 L61 45 L56 45 L66 62 L34 62 L44 45 L39 45 Z"
              stroke={STROKE}
              strokeWidth="2.9"
              strokeLinejoin="round"
            />
            <KawaiiFace cx={50} cy={53} scale={0.62} />
            {/* Snow ground */}
            <path
              className="c-snow"
              d="M22 63 Q50 60 78 63 C73 72 62 77 50 77 C38 77 27 72 22 63 Z"
              stroke={STROKE}
              strokeWidth="2.8"
            />
            {/* Pedestal base */}
            <rect
              className="c-red"
              x="25"
              y="72"
              width="50"
              height="10"
              rx="4"
              stroke={STROKE}
              strokeWidth="3.2"
            />
            <rect
              className="c-gold"
              x="20"
              y="81"
              width="60"
              height="8"
              rx="4"
              stroke={STROKE}
              strokeWidth="3.2"
            />
          </g>
        );

      case 'drum':
        return (
          <g>
            {/* Crossed drumsticks */}
            <path
              d="M24 19 L74 37 M76 19 L26 37"
              fill="none"
              stroke={STROKE}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle className="c-wood" cx="23" cy="18" r="5" stroke={STROKE} strokeWidth="2.8" />
            <circle className="c-wood" cx="77" cy="18" r="5" stroke={STROKE} strokeWidth="2.8" />
            {/* Drum cylinder */}
            <path
              className="c-red"
              d="M22 39 L22 73 C22 83 78 83 78 73 L78 39 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            {/* Zigzag lacing */}
            <path
              className="c-gold"
              d="M23 45 L35 74 L50 48 L65 74 L77 45"
              fill="none"
              stroke={STROKE}
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Top drumhead */}
            <ellipse
              className="c-cream"
              cx="50"
              cy="39"
              rx="28"
              ry="10"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            <KawaiiFace cx={50} cy={63} scale={0.86} />
          </g>
        );

      case 'stocking':
        return (
          <g>
            <Sparkle x={77} y={45} r={4.5} tone="sp-gold" />
            {/* Hanging loop */}
            <path
              d="M39 20 C35 12 45 10 47 18"
              fill="none"
              stroke={STROKE}
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Stocking body */}
            <path
              className="c-red"
              d="M39 32 L67 32 L67 60 C67 74 58 85 41 85 C27 85 21 77 23 68 C25 60 32 57 39 56 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            {/* Toe patch */}
            <path
              className="c-green"
              d="M34 59 C25 61 21 68 24 75 C27 82 34 84 40 84 C39 74 37 66 34 59 Z"
              stroke={STROKE}
              strokeWidth="2.8"
            />
            {/* Fluffy white cuff */}
            <rect
              className="c-snow"
              x="35"
              y="18"
              width="36"
              height="16"
              rx="7"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            <KawaiiFace cx={53} cy={49} scale={0.78} />
          </g>
        );

      case 'santa':
        return (
          <g>
            {/* Santa hat */}
            <path
              className="c-red"
              d="M25 36 C26 16 49 12 72 22 C79 25 81 31 76 36 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            <circle className="c-snow" cx="79" cy="30" r="7" stroke={STROKE} strokeWidth="3.1" />
            {/* Face */}
            <ellipse
              className="c-peach"
              cx="50"
              cy="52"
              rx="24"
              ry="20"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            {/* Fluffy beard */}
            <path
              className="c-snow"
              d="M25 54 C22 68 29 79 38 80 C43 87 57 87 62 80 C71 79 78 68 75 54 C67 60 58 58 50 58 C42 58 33 60 25 54 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            {/* Hat brim */}
            <rect
              className="c-snow"
              x="21"
              y="31"
              width="58"
              height="13"
              rx="6.5"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            {/* Eyes & rosy nose */}
            <circle className="k-eye" cx="40" cy="51" r="2.6" />
            <circle className="k-eye" cx="60" cy="51" r="2.6" />
            <circle className="k-eye-dot" cx="39.2" cy="50.2" r="0.9" />
            <circle className="k-eye-dot" cx="59.2" cy="50.2" r="0.9" />
            <ellipse className="k-cheek" cx="33" cy="55" rx="3.4" ry="2.2" />
            <ellipse className="k-cheek" cx="67" cy="55" rx="3.4" ry="2.2" />
            <circle className="c-pink" cx="50" cy="55" r="4.2" stroke={STROKE} strokeWidth="2.6" />
            <path
              d="M46 65 Q50 69 54 65"
              fill="none"
              stroke={STROKE}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>
        );

      case 'hot-cocoa':
        return (
          <g>
            {/* Steam swirls */}
            <path
              d="M24 28 C20 22 22 16 26 14 M72 28 C76 22 74 16 70 14"
              fill="none"
              stroke={STROKE}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            {/* Mug handle */}
            <path
              className="c-red"
              d="M72 44 C85 44 87 68 71 69"
              fill="none"
              stroke={STROKE}
              strokeWidth="8.5"
              strokeLinecap="round"
            />
            <path
              d="M72 44 C85 44 87 68 71 69"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinecap="round"
              className="c-handle-inner"
            />
            {/* Marshmallows */}
            <rect
              className="c-snow"
              x="31"
              y="22"
              width="16"
              height="16"
              rx="5"
              stroke={STROKE}
              strokeWidth="3"
            />
            <rect
              className="c-snow"
              x="49"
              y="20"
              width="16"
              height="17"
              rx="5"
              stroke={STROKE}
              strokeWidth="3"
            />
            {/* Mug body */}
            <path
              className="c-red"
              d="M20 35 L74 35 L71 75 C70 83 62 86 47 86 C32 86 24 83 23 75 Z"
              stroke={STROKE}
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            {/* Cocoa rim */}
            <ellipse
              className="c-brown"
              cx="47"
              cy="35"
              rx="27"
              ry="7"
              stroke={STROKE}
              strokeWidth="3.1"
            />
            <KawaiiFace cx={47} cy={61} scale={0.98} />
          </g>
        );

      case 'cookie':
        return (
          <g>
            <Sparkle x={16} y={24} r={4.5} tone="sp-gold" />
            <Sparkle x={83} y={76} r={4.5} tone="sp-orange" />
            {/* Round cookie */}
            <circle
              className="c-cookie"
              cx="50"
              cy="50"
              r="33"
              stroke={STROKE}
              strokeWidth="3.3"
            />
            {/* Chocolate chips */}
            <circle className="c-choco" cx="35" cy="31" r="4.2" stroke={STROKE} strokeWidth="2.5" />
            <circle className="c-choco" cx="63" cy="29" r="3.6" stroke={STROKE} strokeWidth="2.5" />
            <circle className="c-choco" cx="27" cy="54" r="3.5" stroke={STROKE} strokeWidth="2.5" />
            <circle className="c-choco" cx="72" cy="51" r="4" stroke={STROKE} strokeWidth="2.5" />
            <circle className="c-choco" cx="40" cy="72" r="3.8" stroke={STROKE} strokeWidth="2.5" />
            <circle className="c-choco" cx="62" cy="70" r="3.5" stroke={STROKE} strokeWidth="2.5" />
            <KawaiiFace cx={50} cy={51} scale={0.98} />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 100 100"
      className={`kawaii-svg ${colored ? 'is-marked' : 'is-unmarked'} ${className}`}
      role="img"
      aria-hidden="true"
    >
      {renderArtwork()}
    </svg>
  );
});

BingoArt.displayName = 'BingoArt';
