import type { CharacterId, CharacterProfile } from '../types/game';

export const CHARACTERS: CharacterProfile[] = [
  {
    id: 'bunny',
    name: 'Bunny',
    tagline: 'Bouncy & Bright',
    accentBg: '#FFF0F5',
    badgeColor: '#FF85A1',
  },
  {
    id: 'penguin',
    name: 'Penguin',
    tagline: 'Cozy & Cheerful',
    accentBg: '#EBF6FF',
    badgeColor: '#5AA9E6',
  },
  {
    id: 'bear',
    name: 'Bear',
    tagline: 'Warm & Snuggly',
    accentBg: '#FFF3E4',
    badgeColor: '#E09153',
  },
  {
    id: 'reindeer',
    name: 'Reindeer',
    tagline: 'Jolly & Sparkly',
    accentBg: '#F4FBE9',
    badgeColor: '#6DBE6E',
  },
];

export const CHARACTER_MAP: Record<CharacterId, CharacterProfile> = Object.fromEntries(
  CHARACTERS.map((c) => [c.id, c])
) as Record<CharacterId, CharacterProfile>;
