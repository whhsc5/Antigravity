import type { BingoItem, BingoItemId, CallableItemId } from '../types/game';

export const FREE_ITEM: BingoItem = {
  id: 'free',
  label: 'FREE',
  pastelBg: '#FFF5C4',
  splashColor: '#FFD447',
};

export const CALLABLE_ITEMS: BingoItem[] = [
  { id: 'snowman', label: 'Snowman', pastelBg: '#E6F7FF', splashColor: '#69C0FF' },
  { id: 'scarf', label: 'Scarf', pastelBg: '#FFE9EC', splashColor: '#FF6B7E' },
  { id: 'star', label: 'Star', pastelBg: '#FFF6C8', splashColor: '#FFC93C' },
  { id: 'penguin', label: 'Penguin', pastelBg: '#E7F3FF', splashColor: '#6AA9FF' },
  { id: 'christmas-tree', label: 'Christmas tree', pastelBg: '#E4F9E8', splashColor: '#43B96E' },
  { id: 'holly', label: 'Holly', pastelBg: '#E5F8E8', splashColor: '#3EB468' },
  { id: 'elf', label: 'Elf', pastelBg: '#E8F9EA', splashColor: '#4EC26E' },
  { id: 'ribbon-bow', label: 'Ribbon bow', pastelBg: '#FFE8EE', splashColor: '#FF5D78' },
  { id: 'mitten', label: 'Mitten', pastelBg: '#FFEAE8', splashColor: '#F26457' },
  { id: 'christmas-lights', label: 'Christmas lights', pastelBg: '#FFF7D6', splashColor: '#FFB830' },
  { id: 'candy-cane', label: 'Candy cane', pastelBg: '#FFE8EC', splashColor: '#F25C69' },
  { id: 'ornament', label: 'Ornament', pastelBg: '#F3EAFF', splashColor: '#A97BFF' },
  { id: 'candle', label: 'Candle', pastelBg: '#FFF3D9', splashColor: '#FFA940' },
  { id: 'gingerbread-man', label: 'Gingerbread man', pastelBg: '#FCECD9', splashColor: '#E08A43' },
  { id: 'angel', label: 'Angel', pastelBg: '#FFF6DA', splashColor: '#F6C945' },
  { id: 'sleigh', label: 'Sleigh', pastelBg: '#FFEAE8', splashColor: '#E55A52' },
  { id: 'present', label: 'Present', pastelBg: '#E8F6FF', splashColor: '#56B2F7' },
  { id: 'ice-skate', label: 'Ice skate', pastelBg: '#E6F8FF', splashColor: '#62C8EE' },
  { id: 'wreath', label: 'Wreath', pastelBg: '#E4F9E9', splashColor: '#3EB468' },
  { id: 'lantern', label: 'Lantern', pastelBg: '#FFF3D4', splashColor: '#F8A935' },
  { id: 'fireplace', label: 'Fireplace', pastelBg: '#FFECE0', splashColor: '#F27D42' },
  { id: 'sled', label: 'Sled', pastelBg: '#FCEEE2', splashColor: '#D97B48' },
  { id: 'bell', label: 'Bell', pastelBg: '#FFF6CE', splashColor: '#F7C236' },
  { id: 'reindeer', label: 'Reindeer', pastelBg: '#FAECDC', splashColor: '#C97B42' },
  { id: 'santa-hat', label: 'Santa hat', pastelBg: '#FFE9E9', splashColor: '#EE5656' },
  { id: 'snowflake', label: 'Snowflake', pastelBg: '#E7F7FF', splashColor: '#5CC3F6' },
  { id: 'snow-globe', label: 'Snow globe', pastelBg: '#EAF5FF', splashColor: '#6FB8F7' },
  { id: 'drum', label: 'Drum', pastelBg: '#FFF1DF', splashColor: '#F26B5B' },
  { id: 'stocking', label: 'Stocking', pastelBg: '#FFEAE9', splashColor: '#EC5B5B' },
  { id: 'santa', label: 'Santa', pastelBg: '#FFE8E8', splashColor: '#ED5454' },
  { id: 'hot-cocoa', label: 'Hot cocoa', pastelBg: '#F9ECE2', splashColor: '#BA6D46' },
  { id: 'cookie', label: 'Cookie', pastelBg: '#FCF0DC', splashColor: '#D68D45' },
];

export const ITEM_MAP: Record<BingoItemId, BingoItem> = {
  free: FREE_ITEM,
  ...(Object.fromEntries(CALLABLE_ITEMS.map((item) => [item.id, item])) as Record<
    CallableItemId,
    BingoItem
  >),
};

export const ALL_CALLABLE_IDS: CallableItemId[] = CALLABLE_ITEMS.map(
  (item) => item.id as CallableItemId
);
