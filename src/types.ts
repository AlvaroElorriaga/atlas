export type CountryStatus = 'visited' | 'layover' | 'wish';

export interface Country {
  code: string;
  cc2: string;
  name: string;
  cont: string;
  counted: boolean;
  lat: number;
  lon: number;
  area: number;
  borders: string[];
}

/** [nombre, país (cca3), lat, lon, población, nombre original?] */
/** [nombre, país, lat, lon, habitantes (-1 = isla/región/lugar), nombre original?, tipo?] */
export type CityRow = [string, string, number, number, number, string?, string?];

export interface UnescoSite {
  id: string;
  name: string;
  en: string;
  code: string;
  lat: number;
  lon: number;
  cat: string;
}

export interface Stop {
  id: string;
  name: string;
  code: string;
  lat: number;
  lon: number;
  days?: number;
  note?: string;
  rating?: number;
  companions?: string[];
  photoIds?: string[];
}

export const EXPENSE_KEYS = ['vuelos', 'alojamiento', 'comida', 'transporte', 'actividades', 'otros'] as const;
export type ExpenseKey = (typeof EXPENSE_KEYS)[number];
export const EXPENSE_LABEL: Record<ExpenseKey, string> = {
  vuelos: 'Vuelos',
  alojamiento: 'Alojamiento',
  comida: 'Comida',
  transporte: 'Transporte allí',
  actividades: 'Actividades',
  otros: 'Otros',
};

export interface Trip {
  id: string;
  name: string;
  start: string; // aaaa-mm-dd
  end: string;
  stops: Stop[];
  expenses?: Partial<Record<ExpenseKey, number>>;
  createdAt: number;
}

export interface Sight {
  id: string;
  name: string;
  unescoId?: string;
  code: string;
  lat: number;
  lon: number;
  status: 'seen' | 'wish';
  date?: string;
  tripId?: string;
  note?: string;
  rating?: number;
  photoIds?: string[];
  createdAt: number;
}

export interface CountryMark {
  id: string; // código del país
  status: CountryStatus;
  date?: string;
  coverPhotoId?: string;
}

export interface Challenge {
  id: string;
  title: string;
  done: boolean;
  date?: string;
  createdAt: number;
}

export interface Settings {
  home: { name: string; lat: number; lon: number; code: string };
  /** Segundas residencias (p. ej. casa de veraneo): salen en el mapa y sus fotos no se proponen como viaje. */
  otherHomes?: { name: string; lat: number; lon: number; code: string }[];
  theme: 'dark' | 'light';
  hiddenAchievements: string[];
}

export interface PhotoMeta {
  id: string;
  thumb: string; // data URL pequeño
  w: number;
  h: number;
  takenAt?: string;
  lat?: number;
  lon?: number;
}

export const DEFAULT_SETTINGS: Settings = {
  home: { name: 'Bilbao', lat: 43.2627, lon: -2.9253, code: 'ESP' },
  theme: 'dark',
  hiddenAchievements: [],
};

/** Fotos como máximo por parada o imprescindible. */
export const MAX_PHOTOS = 6;
