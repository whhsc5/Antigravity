import React from 'react';
import type { CharacterId } from '../../types/game';

const INK = '#231F20';

function CharacterHead({ character }: { character: CharacterId }) {
  switch (character) {
    case 'bunny':
      return (
        <g>
          {/* Tall bunny ears */}
          <path
            d="M36 46 C26 14 35 6 43 12 C48 16 49 30 48 44 Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M37 42 C32 22 36 14 41 18 C44 21 44 31 44 41 Z"
            fill="#FFB6C7"
          />
          <path
            d="M64 46 C74 14 65 6 57 12 C52 16 51 30 52 44 Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M63 42 C68 22 64 14 59 18 C56 21 56 31 56 41 Z"
            fill="#FFB6C7"
          />
          {/* Fluffy head */}
          <path
            d="M27 59 C27 42 38 35 50 35 C62 35 73 42 73 59 C73 72 64 79 50 79 C36 79 27 72 27 59 Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="3.2"
          />
          {/* Fluffy tuft */}
          <path
            d="M44 36 C46 29 51 30 51 35 C54 30 58 32 57 37"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Big sparkly kawaii eyes */}
          <circle cx="40" cy="58" r="5" fill="#2A1E1C" />
          <circle cx="60" cy="58" r="5" fill="#2A1E1C" />
          <circle cx="38.4" cy="56" r="1.8" fill="#FFFFFF" />
          <circle cx="58.4" cy="56" r="1.8" fill="#FFFFFF" />
          <circle cx="41.5" cy="60" r="0.9" fill="#FFFFFF" />
          <circle cx="61.5" cy="60" r="0.9" fill="#FFFFFF" />
          {/* Rosy cheeks */}
          <ellipse cx="32.5" cy="64" rx="4.2" ry="2.4" fill="#FFA6B8" />
          <ellipse cx="67.5" cy="64" rx="4.2" ry="2.4" fill="#FFA6B8" />
          {/* Cute nose & w smile */}
          <path d="M48 63 L52 63 L50 65.5 Z" fill="#FF8FA3" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <path
            d="M45.5 67.5 Q47.8 70.5 50 67.5 Q52.2 70.5 54.5 67.5"
            fill="none"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      );

    case 'penguin':
      return (
        <g>
          {/* Earmuffs */}
          <path d="M25 56 C25 25 75 25 75 56" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          <ellipse cx="23" cy="57" rx="6.5" ry="10" fill="#F05D5E" stroke={INK} strokeWidth="3" />
          <ellipse cx="77" cy="57" rx="6.5" ry="10" fill="#F05D5E" stroke={INK} strokeWidth="3" />
          {/* Round head */}
          <ellipse cx="50" cy="57" rx="24" ry="22" fill="#465C7A" stroke={INK} strokeWidth="3.2" />
          {/* White face heart */}
          <path
            d="M50 47 C43 39 31 44 31 58 C31 71 40 78 50 78 C60 78 69 71 69 58 C69 44 57 39 50 47 Z"
            fill="#FFFFFF"
            stroke={INK}
            strokeWidth="2.8"
          />
          <circle cx="40.5" cy="57" r="4.5" fill="#231F20" />
          <circle cx="59.5" cy="57" r="4.5" fill="#231F20" />
          <circle cx="39" cy="55.3" r="1.6" fill="#FFFFFF" />
          <circle cx="58" cy="55.3" r="1.6" fill="#FFFFFF" />
          <ellipse cx="34.5" cy="63" rx="3.8" ry="2.2" fill="#FFA6B8" />
          <ellipse cx="65.5" cy="63" rx="3.8" ry="2.2" fill="#FFA6B8" />
          {/* Beak */}
          <path
            d="M45 60 Q50 58 55 60 L50 66.5 Z"
            fill="#FFA93A"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </g>
      );

    case 'bear':
      return (
        <g>
          {/* Round bear ears */}
          <circle cx="30" cy="39" r="10" fill="#C98A56" stroke={INK} strokeWidth="3.2" />
          <circle cx="30" cy="39" r="5" fill="#F2C69C" />
          <circle cx="70" cy="39" r="10" fill="#C98A56" stroke={INK} strokeWidth="3.2" />
          <circle cx="70" cy="39" r="5" fill="#F2C69C" />
          {/* Cozy Santa mini-hat on ear */}
          <path
            d="M55 34 C60 20 75 20 80 31 L62 39 Z"
            fill="#EE5B5B"
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="81" cy="30" r="4.5" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
          {/* Head */}
          <ellipse cx="50" cy="58" rx="24" ry="21" fill="#C98A56" stroke={INK} strokeWidth="3.2" />
          {/* Snout */}
          <ellipse cx="50" cy="64" rx="11.5" ry="8.5" fill="#FCE5CB" stroke={INK} strokeWidth="2.4" />
          <circle cx="39" cy="54" r="4.2" fill="#231F20" />
          <circle cx="61" cy="54" r="4.2" fill="#231F20" />
          <circle cx="37.6" cy="52.4" r="1.5" fill="#FFFFFF" />
          <circle cx="59.6" cy="52.4" r="1.5" fill="#FFFFFF" />
          <ellipse cx="32.5" cy="60.5" rx="3.8" ry="2.3" fill="#FFA6B8" />
          <ellipse cx="67.5" cy="60.5" rx="3.8" ry="2.3" fill="#FFA6B8" />
          <ellipse cx="50" cy="61" rx="4.2" ry="3" fill="#5A3925" />
          <path
            d="M46 66 Q50 70 54 66"
            fill="none"
            stroke={INK}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </g>
      );

    case 'reindeer':
      return (
        <g>
          {/* Antlers */}
          <path
            d="M36 37 L28 16 M31 25 L21 23 M34 29 L41 21"
            fill="none"
            stroke="#7B4B2A"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M64 37 L72 16 M69 25 L79 23 M66 29 L59 21"
            fill="none"
            stroke="#7B4B2A"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          {/* Ears */}
          <ellipse cx="25" cy="46" rx="9" ry="5.5" transform="rotate(-18 25 46)" fill="#B97A4B" stroke={INK} strokeWidth="3" />
          <ellipse cx="75" cy="46" rx="9" ry="5.5" transform="rotate(18 75 46)" fill="#B97A4B" stroke={INK} strokeWidth="3" />
          {/* Head */}
          <ellipse cx="50" cy="58" rx="23.5" ry="21" fill="#B97A4B" stroke={INK} strokeWidth="3.2" />
          {/* Snout */}
          <ellipse cx="50" cy="65" rx="12" ry="9" fill="#FCE5CB" stroke={INK} strokeWidth="2.4" />
          <circle cx="39.5" cy="54" r="4.2" fill="#231F20" />
          <circle cx="60.5" cy="54" r="4.2" fill="#231F20" />
          <circle cx="38" cy="52.4" r="1.5" fill="#FFFFFF" />
          <circle cx="59" cy="52.4" r="1.5" fill="#FFFFFF" />
          <ellipse cx="33" cy="60.5" rx="3.8" ry="2.2" fill="#FFA6B8" />
          <ellipse cx="67" cy="60.5" rx="3.8" ry="2.2" fill="#FFA6B8" />
          {/* Bright red Rudolph nose */}
          <circle cx="50" cy="61.5" r="5.2" fill="#F04D4D" stroke={INK} strokeWidth="2.6" />
          <circle cx="48.5" cy="60" r="1.4" fill="#FFD1D1" />
          <path
            d="M46 68.5 Q50 72 54 68.5"
            fill="none"
            stroke={INK}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </g>
      );
  }
}

export const CharacterAvatar: React.FC<{ character: CharacterId; className?: string }> = ({
  character,
  className = '',
}) => {
  return (
    <svg viewBox="0 0 100 92" className={`character-avatar-svg ${className}`} aria-hidden="true">
      <CharacterHead character={character} />
    </svg>
  );
};

/**
 * Full Victory Celebration illustration matching the pastel sky-blue #1 podium + medal + golden trophy reference!
 */
export const VictoryPodiumArt: React.FC<{ character: CharacterId }> = ({ character }) => {
  const pawColor =
    character === 'bunny'
      ? '#FFFDF5'
      : character === 'penguin'
        ? '#465C7A'
        : character === 'bear'
          ? '#C98A56'
          : '#B97A4B';

  return (
    <svg viewBox="0 0 260 250" className="victory-podium-svg" role="img" aria-label="Winner on number one podium holding trophy">
      {/* Soft radial spotlight halo */}
      <circle cx="130" cy="122" r="106" fill="#E4FCFF" opacity="0.88" />
      <circle cx="130" cy="122" r="78" fill="#F2FEFF" opacity="0.85" />

      {/* Ground shadow */}
      <ellipse cx="130" cy="228" rx="94" ry="12" fill="#9BDDF0" opacity="0.7" />

      {/* Festive curly ribbons & sparkles */}
      <g className="victory-float-accents">
        <path
          d="M36 78 C42 71 49 75 46 82 C43 87 51 89 58 83"
          fill="none"
          stroke="#593A3A"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M202 62 C209 55 216 60 212 67 C209 73 218 75 225 68"
          fill="none"
          stroke="#C44949"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M52 142 C58 137 64 141 61 147 C58 152 65 154 71 149"
          fill="none"
          stroke="#593A3A"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M196 150 C202 145 208 149 205 155 C202 160 209 162 215 157"
          fill="none"
          stroke="#593A3A"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <rect x="64" y="64" width="10" height="10" rx="2" transform="rotate(24 69 69)" fill="#FF6B6B" stroke={INK} strokeWidth="2" />
        <rect x="33" y="114" width="9" height="14" rx="2" transform="rotate(-18 37 121)" fill="#FF6B6B" stroke={INK} strokeWidth="2" />
        <rect x="193" y="45" width="9" height="12" rx="2" transform="rotate(14 197 51)" fill="#FF6B6B" stroke={INK} strokeWidth="2" />
        <rect x="122" y="25" width="9" height="9" rx="2" transform="rotate(16 126 29)" fill="#9BA8F2" stroke={INK} strokeWidth="2" />
        <rect x="218" y="128" width="10" height="10" rx="2" transform="rotate(-24 223 133)" fill="#FF6B6B" stroke={INK} strokeWidth="2" />
        <rect x="187" y="118" width="9" height="9" rx="2" transform="rotate(22 191 122)" fill="#9BA8F2" stroke={INK} strokeWidth="2" />
        <rect x="44" y="164" width="8" height="8" rx="1.5" transform="rotate(42 48 168)" fill="#A9B7F5" stroke={INK} strokeWidth="2" />
      </g>

      {/* #1 Podium */}
      <g>
        {/* Top platform surface */}
        <polygon
          points="79,154 176,154 172,163 83,163"
          fill="#BCAAB0"
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Left step top */}
        <polygon
          points="36,184 82,184 82,193 42,193"
          fill="#BCAAB0"
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Right step top */}
        <polygon
          points="173,184 220,184 214,193 173,193"
          fill="#BCAAB0"
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Main podium front body */}
        <path
          d="M42,193 L82,193 L82,163 L173,163 L173,193 L214,193 L222,226 L34,226 Z"
          fill="#DDD1D5"
          stroke={INK}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Bottom base accent */}
        <rect x="34" y="219" width="188" height="7" fill="#BCAAB0" stroke={INK} strokeWidth="2.6" />
        {/* Big bold "1" */}
        <path
          d="M117 183 L130 171 L130 212 M121 212 H140"
          fill="none"
          stroke="#6E1E14"
          strokeWidth="7.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Animated bouncing champion character + trophy */}
      <g className="victory-buddy-bounce">
        {/* Shoes / feet */}
        <ellipse cx="111" cy="152" rx="10" ry="6" fill="#E86252" stroke={INK} strokeWidth="2.8" />
        <ellipse cx="145" cy="152" rx="10" ry="6" fill="#E86252" stroke={INK} strokeWidth="2.8" />

        {/* Shorts */}
        <path
          d="M101 134 L155 134 L159 148 L135 148 L128 142 L121 148 L97 148 Z"
          fill="#90CE7C"
          stroke={INK}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />

        {/* Waving left arm */}
        <path
          d="M95 117 C80 112 72 103 77 95 C81 90 91 96 101 106 Z"
          fill={pawColor}
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Right arm raising trophy */}
        <path
          d="M159 114 C172 110 183 101 180 93 C177 88 167 94 156 104 Z"
          fill={pawColor}
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Cozy striped sweater */}
        <path
          d="M95 103 L161 103 L165 123 L156 124 L155 136 L101 136 L100 124 L91 123 Z"
          fill="#8BB8EE"
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect x="101" y="121" width="54" height="7" fill="#FFFFFF" />

        {/* Gold winner medal on red ribbon */}
        <path
          d="M111 103 L128 122 L145 103"
          fill="none"
          stroke="#EC5C6A"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M111 103 L128 122 L145 103"
          fill="none"
          stroke={INK}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="128" cy="124" r="8.5" fill="#FFD447" stroke={INK} strokeWidth="2.8" />
        <circle cx="128" cy="124" r="4.2" fill="#FFF0A8" />

        {/* Gleaming Golden Trophy */}
        <g transform="translate(173, 56) rotate(12)" className="victory-trophy-gleam">
          {/* Handles */}
          <path
            d="M4 16 C-12 18 -11 37 5 39"
            fill="none"
            stroke="#F6C84C"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M4 16 C-12 18 -11 37 5 39"
            fill="none"
            stroke={INK}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M42 16 C58 18 57 37 41 39"
            fill="none"
            stroke="#F6C84C"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M42 16 C58 18 57 37 41 39"
            fill="none"
            stroke={INK}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* Stem & base */}
          <rect x="18" y="46" width="10" height="17" fill="#F6C84C" stroke={INK} strokeWidth="2.8" />
          <path
            d="M9 62 L37 62 L41 70 L5 70 Z"
            fill="#F6C84C"
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Cup bowl */}
          <path
            d="M3 10 L43 10 C43 34 35 49 23 49 C11 49 3 34 3 10 Z"
            fill="#FFD447"
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Shine stripe */}
          <path d="M13 16 L16 41" stroke="#FFF4B8" strokeWidth="5" strokeLinecap="round" opacity="0.85" />
          {/* Rim */}
          <ellipse cx="23" cy="10" rx="20" ry="6.5" fill="#F2B82E" stroke={INK} strokeWidth="2.8" />
        </g>

        {/* Character head perched cleanly on shoulders */}
        <g transform="translate(74, 24) scale(1.08)">
          <CharacterHead character={character} />
        </g>
      </g>
    </svg>
  );
};
