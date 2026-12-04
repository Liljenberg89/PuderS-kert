import type { Resort } from "./schemas";

/**
 * Orterna i PuderSäkert. Valideras mot ResortListSchema i resorts.test.ts.
 *
 * Höjdregel (m ö.h.):
 * - baseElevation = huvudbyns dalstation, inte områdets lägsta nedfart
 *   (Davos räknas från Davos, inte från Küblis).
 * - topElevation = högsta liftstationen (inte bergets topp).
 * Källor, i första hand: skiresort.info. Därefter OnTheSnow, ortens officiella sajt och Wikipedia.
 * Uppslaget 2026-12-03. Osäkra värden är markerade med OSÄKER.
 *
 * Koordinater: skidområdet (liftbasen i huvudbyn). ERA5 har ett rutnät på 9–25 km,
 * så fel på någon kilometer spelar liten roll. Höjden sätts explicit via `elevation`.
 *
 * `id` används i URL:er och får aldrig ändras.
 */
export const resorts: readonly Resort[] = [
  // Sverige
  {
    id: "salen",
    name: "Sälen",
    country: "SE",
    region: "Dalarna",
    lat: 61.1563,
    lon: 13.1851,
    baseElevation: 579,
    topElevation: 887,
  }, // Lindvallen/Högfjället
  {
    id: "are",
    name: "Åre",
    country: "SE",
    region: "Jämtland",
    lat: 63.3998,
    lon: 13.0803,
    baseElevation: 380,
    topElevation: 1274,
  },
  {
    id: "idre-fjall",
    name: "Idre Fjäll",
    country: "SE",
    region: "Dalarna",
    lat: 61.8817,
    lon: 12.8385,
    baseElevation: 588,
    topElevation: 890,
  },
  {
    id: "vemdalen",
    name: "Vemdalen",
    country: "SE",
    region: "Härjedalen",
    lat: 62.475,
    lon: 13.97,
    baseElevation: 592,
    topElevation: 946,
  }, // Vemdalsskalet
  {
    id: "branas",
    name: "Branäs",
    country: "SE",
    region: "Värmland",
    lat: 60.75,
    lon: 12.867,
    baseElevation: 152,
    topElevation: 567,
  },
  {
    id: "klappen",
    name: "Kläppen",
    country: "SE",
    region: "Dalarna",
    lat: 61.0193,
    lon: 13.3342,
    baseElevation: 340,
    topElevation: 655,
  },
  {
    id: "funasdalen",
    name: "Funäsdalen",
    country: "SE",
    region: "Härjedalen",
    lat: 62.5461,
    lon: 12.5418,
    baseElevation: 663,
    topElevation: 977,
  }, // Funäsdalsberget
  {
    id: "riksgransen",
    name: "Riksgränsen",
    country: "SE",
    region: "Lappland",
    lat: 68.4278,
    lon: 18.1222,
    baseElevation: 520,
    topElevation: 909,
  },
  {
    id: "hemavan",
    name: "Hemavan",
    country: "SE",
    region: "Lappland",
    lat: 65.816,
    lon: 15.088,
    baseElevation: 470,
    topElevation: 1135,
  },

  // Norge
  {
    id: "trysil",
    name: "Trysil",
    country: "NO",
    region: "Innlandet",
    lat: 61.3103,
    lon: 12.2657,
    baseElevation: 395,
    topElevation: 1100,
  },
  {
    id: "hemsedal",
    name: "Hemsedal",
    country: "NO",
    region: "Buskerud",
    lat: 60.8465,
    lon: 8.556,
    baseElevation: 620,
    topElevation: 1450,
  },
  {
    id: "geilo",
    name: "Geilo",
    country: "NO",
    region: "Buskerud",
    lat: 60.5322,
    lon: 8.2036,
    baseElevation: 779,
    topElevation: 1178,
  },
  {
    id: "hafjell",
    name: "Hafjell",
    country: "NO",
    region: "Innlandet",
    lat: 61.2331,
    lon: 10.437,
    baseElevation: 195,
    topElevation: 1059,
  },
  {
    id: "narvik",
    name: "Narvik",
    country: "NO",
    region: "Nordland",
    lat: 68.433,
    lon: 17.418,
    baseElevation: 136,
    topElevation: 1006,
  }, // Narvikfjellet

  // Österrike
  {
    id: "st-anton",
    name: "St. Anton am Arlberg",
    country: "AT",
    region: "Tyrolen",
    lat: 47.13,
    lon: 10.26,
    baseElevation: 1304,
    topElevation: 2811,
  },
  {
    id: "lech-zuers",
    name: "Lech-Zürs",
    country: "AT",
    region: "Vorarlberg",
    lat: 47.2085,
    lon: 10.142,
    baseElevation: 1450,
    topElevation: 2440,
  }, // OSÄKER: Lech-sidan, uppgifter finns bara för hela Ski Arlberg
  {
    id: "soelden",
    name: "Sölden",
    country: "AT",
    region: "Tyrolen",
    lat: 46.9685,
    lon: 10.9974,
    baseElevation: 1350,
    topElevation: 3340,
  },
  {
    id: "kitzbuehel",
    name: "Kitzbühel",
    country: "AT",
    region: "Tyrolen",
    lat: 47.4467,
    lon: 12.3925,
    baseElevation: 800,
    topElevation: 2000,
  },
  {
    id: "ischgl",
    name: "Ischgl",
    country: "AT",
    region: "Tyrolen",
    lat: 46.9926,
    lon: 10.2985,
    baseElevation: 1360,
    topElevation: 2872,
  },
  {
    id: "bad-gastein",
    name: "Bad Gastein",
    country: "AT",
    region: "Salzburg",
    lat: 47.1,
    lon: 13.0167,
    baseElevation: 860,
    topElevation: 2300,
  },
  {
    id: "obertauern",
    name: "Obertauern",
    country: "AT",
    region: "Salzburg",
    lat: 47.2496,
    lon: 13.559,
    baseElevation: 1630,
    topElevation: 2313,
  },

  // Schweiz
  {
    id: "zermatt",
    name: "Zermatt",
    country: "CH",
    region: "Valais",
    lat: 46.0207,
    lon: 7.7491,
    baseElevation: 1620,
    topElevation: 3899,
  },
  {
    id: "st-moritz",
    name: "St. Moritz",
    country: "CH",
    region: "Graubünden",
    lat: 46.4908,
    lon: 9.8355,
    baseElevation: 1772,
    topElevation: 3057,
  }, // Corviglia
  {
    id: "verbier",
    name: "Verbier",
    country: "CH",
    region: "Valais",
    lat: 46.0967,
    lon: 7.2276,
    baseElevation: 1500,
    topElevation: 3330,
  },
  {
    id: "davos",
    name: "Davos",
    country: "CH",
    region: "Graubünden",
    lat: 46.8027,
    lon: 9.836,
    baseElevation: 1560,
    topElevation: 2844,
  }, // Parsenn
  {
    id: "engelberg",
    name: "Engelberg",
    country: "CH",
    region: "Obwalden",
    lat: 46.82,
    lon: 8.405,
    baseElevation: 1003,
    topElevation: 3020,
  }, // Titlis
  {
    id: "andermatt",
    name: "Andermatt",
    country: "CH",
    region: "Uri",
    lat: 46.6355,
    lon: 8.594,
    baseElevation: 1444,
    topElevation: 2961,
  }, // Gemsstock

  // Frankrike
  {
    id: "chamonix",
    name: "Chamonix",
    country: "FR",
    region: "Haute-Savoie",
    lat: 45.9237,
    lon: 6.8694,
    baseElevation: 1035,
    topElevation: 2765,
  }, // OSÄKER: flera områden. Top = Grands Montets (Bochard), toppstationen 3 275 m stängd t.o.m. 2026/27
  {
    id: "val-thorens",
    name: "Val Thorens",
    country: "FR",
    region: "Savoie",
    lat: 45.2977,
    lon: 6.58,
    baseElevation: 2300,
    topElevation: 3230,
  },
  {
    id: "les-deux-alpes",
    name: "Les Deux Alpes",
    country: "FR",
    region: "Isère",
    lat: 45.0122,
    lon: 6.1244,
    baseElevation: 1650,
    topElevation: 3600,
  },
  {
    id: "tignes",
    name: "Tignes",
    country: "FR",
    region: "Savoie",
    lat: 45.4692,
    lon: 6.9061,
    baseElevation: 2100,
    topElevation: 3456,
  },
  {
    id: "val-disere",
    name: "Val d'Isère",
    country: "FR",
    region: "Savoie",
    lat: 45.4506,
    lon: 6.9781,
    baseElevation: 1850,
    topElevation: 3300,
  }, // OSÄKER: källor anger 3 300–3 488 m för Val d'Isère-sidan
  {
    id: "la-grave",
    name: "La Grave",
    country: "FR",
    region: "Hautes-Alpes",
    lat: 45.0455,
    lon: 6.306,
    baseElevation: 1450,
    topElevation: 3550,
  }, // Girose-glaciären, gondolen går till 3 200 m
  {
    id: "les-arcs",
    name: "Les Arcs",
    country: "FR",
    region: "Savoie",
    lat: 45.572,
    lon: 6.828,
    baseElevation: 1800,
    topElevation: 3226,
  }, // Arc 1800, Aiguille Rouge

  // Italien
  {
    id: "livigno",
    name: "Livigno",
    country: "IT",
    region: "Lombardiet",
    lat: 46.5451,
    lon: 10.1414,
    baseElevation: 1816,
    topElevation: 2798,
  },
  {
    id: "canazei",
    name: "Canazei",
    country: "IT",
    region: "Trentino",
    lat: 46.475,
    lon: 11.7733,
    baseElevation: 1460,
    topElevation: 2239,
  }, // OSÄKER: Belvedere, enligt Trentinos turistsajt
  {
    id: "selva-val-gardena",
    name: "Selva di Val Gardena",
    country: "IT",
    region: "Sydtyrolen",
    lat: 46.55,
    lon: 11.767,
    baseElevation: 1563,
    topElevation: 2518,
  }, // Val Gardena, topp = Seceda
  {
    id: "sestriere",
    name: "Sestriere",
    country: "IT",
    region: "Piemonte",
    lat: 44.95,
    lon: 6.883,
    baseElevation: 2035,
    topElevation: 2823,
  }, // Monte Motta
  {
    id: "la-thuile",
    name: "La Thuile",
    country: "IT",
    region: "Aostadalen",
    lat: 45.713,
    lon: 6.952,
    baseElevation: 1176,
    topElevation: 2800,
  }, // OSÄKER: topp 2 641–2 800 m beroende på källa
  {
    id: "alagna",
    name: "Alagna (Monterosa)",
    country: "IT",
    region: "Piemonte",
    lat: 45.854,
    lon: 7.938,
    baseElevation: 1212,
    topElevation: 3275,
  }, // Punta Indren, nås för offpist
];
