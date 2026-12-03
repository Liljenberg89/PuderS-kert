export type Country = "SE" | "NO" | "AT" | "FR" | "CH" | "IT";

export interface Resort {
  id: string;
  name: string;
  country: Country;
  latitude: number;
  longitude: number;
}

export const resorts: Resort[] = [
  { id: "salen", name: "Sälen", country: "SE", latitude: 61.1594, longitude: 13.2636 },
  { id: "are", name: "Åre", country: "SE", latitude: 63.3998, longitude: 13.0803 },
  { id: "idre-fjall", name: "Idre Fjäll", country: "SE", latitude: 61.8817, longitude: 12.8385 },
  { id: "vemdalen", name: "Vemdalen", country: "SE", latitude: 62.4508, longitude: 13.9463 },
  { id: "branas", name: "Branäs", country: "SE", latitude: 60.7500, longitude: 12.8670 },
  { id: "klappen", name: "Kläppen", country: "SE", latitude: 61.0193, longitude: 13.3342 },
  { id: "funasdalen", name: "Funäsdalen", country: "SE", latitude: 62.5461, longitude: 12.5418 },
  { id: "riksgransen", name: "Riksgränsen", country: "SE", latitude: 68.4278, longitude: 18.1222 },

  { id: "trysil", name: "Trysil", country: "NO", latitude: 61.3103, longitude: 12.2657 },
  { id: "hemsedal", name: "Hemsedal", country: "NO", latitude: 60.8465, longitude: 8.5560 },
  { id: "geilo", name: "Geilo", country: "NO", latitude: 60.5322, longitude: 8.2036 },
  { id: "hafjell", name: "Hafjell", country: "NO", latitude: 61.2331, longitude: 10.4370 },

  { id: "st-anton", name: "St. Anton am Arlberg", country: "AT", latitude: 47.13, longitude: 10.26 },
  { id: "soelden", name: "Sölden", country: "AT", latitude: 46.9685, longitude: 10.9974 },
  { id: "kitzbuehel", name: "Kitzbühel", country: "AT", latitude: 47.4467, longitude: 12.3925 },
  { id: "ischgl", name: "Ischgl", country: "AT", latitude: 46.9926, longitude: 10.2985 },
  { id: "bad-gastein", name: "Bad Gastein", country: "AT", latitude: 47.1000, longitude: 13.0167 },

  { id: "chamonix", name: "Chamonix", country: "FR", latitude: 45.9237, longitude: 6.8694 },
  { id: "val-thorens", name: "Val Thorens", country: "FR", latitude: 45.2977, longitude: 6.58 },
  { id: "les-deux-alpes", name: "Les Deux Alpes", country: "FR", latitude: 45.0122, longitude: 6.1244 },
  { id: "tignes", name: "Tignes", country: "FR", latitude: 45.4692, longitude: 6.9061 },
  { id: "val-disere", name: "Val d'Isère", country: "FR", latitude: 45.4506, longitude: 6.9781 },

  { id: "zermatt", name: "Zermatt", country: "CH", latitude: 46.0207, longitude: 7.7491 },
  { id: "st-moritz", name: "St. Moritz", country: "CH", latitude: 46.4908, longitude: 9.8355 },
  { id: "verbier", name: "Verbier", country: "CH", latitude: 46.0967, longitude: 7.2276 },
  { id: "davos", name: "Davos", country: "CH", latitude: 46.8027, longitude: 9.8360 },

  { id: "livigno", name: "Livigno", country: "IT", latitude: 46.5451, longitude: 10.1414 },
  { id: "canazei", name: "Canazei", country: "IT", latitude: 46.4750, longitude: 11.7733 },
  { id: "selva-val-gardena", name: "Selva di Val Gardena", country: "IT", latitude: 46.5500, longitude: 11.7670 },
  { id: "sestriere", name: "Sestriere", country: "IT", latitude: 44.9500, longitude: 6.8830 },
];

export function findResortById(id: string): Resort | undefined {
  return resorts.find((resort) => resort.id === id);
}
