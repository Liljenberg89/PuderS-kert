# 0002. Open-Meteo-hämtning: modell era5_seamless, UTC, ett anrop per ort × säsong, viktbudget

- Status: accepterad
- Datum: 2026-12-04

## Kontext

Dataskriptet (ADR 0001) hämtar snöfall per timme från Open-Meteos archive-API för 40 orter × 20 säsonger. Tre saker måste vara fasta för att serien ska gå att jämföra över år och orter: modellen, höjden och tidszonen. "Best Match" blandar modeller över tid och ger en ohomogen serie. Gratisnivån tillåter 600/min, 5 000/h och 10 000/dygn viktade anrop per IP, och ett anrop räknas som flera när det täcker mer än 14 dagar.

Experiment (T11, `npm run data:experiment`), säsong 2023/24, snöfall i cm:

| Ort       | Modell        | nan (cellhöjd) | dal | mitt | topp | Puderdagar ≥ 15 cm (mitt) |
| --------- | ------------- | -------------- | --- | ---- | ---- | ------------------------- |
| Åre       | era5          | 206 (543 m)    | 101 | 188  | 206  | 0                         |
| Åre       | era5_seamless | 206 (612 m)    | 110 | 202  | 206  | 0                         |
| St. Anton | era5          | 621 (1632 m)   | 191 | 607  | 621  | 8                         |
| St. Anton | era5_seamless | 621 (2143 m)   | 243 | 621  | 621  | 8                         |
| Chamonix  | era5          | 675 (1702 m)   | 43  | 574  | 675  | 11                        |
| Chamonix  | era5_seamless | 675 (2337 m)   | 120 | 606  | 675  | 9                         |

- `era5_land` saknar snöfall (bara null) och går inte att använda.
- `ecmwf_ifs` finns bara från 2017 och `cerra` inte för de senaste åren, så de täcker inte 20 säsonger.
- `era5` och `era5_seamless` har samma snöfall vid cellhöjden. Begärd höjd **minskar** snöfallet under cellhöjden (snö blir regn med nedskalad temperatur) men **ökar** det aldrig över. Topp ger samma värde som cellhöjden.
- ERA5 (~25–30 km) jämnar ut dumpar kraftigt. Åre fick högst 9 cm på 24 timmar under en hel säsong. Gränsen för puderdag måste därför kalibreras mot den fulla datan (T12), och siffrorna visas som relativa, inte som exakta cm.

## Beslut

- Vi låser modellen till **`era5_seamless`** (`OPEN_METEO_MODEL` i `packages/core`, skrivs till `meta.json`). Snöfallet kommer från ERA5, och ERA5-Lands finare terräng och temperatur (~9 km) används när snöfallet skalas ner till mäthöjden. Den finns för hela perioden och är homogen.
- Vi behåller **mitthöjd** (`round((bas + topp) / 2)`) som mäthöjd. Dal underskattar snön kraftigt i Alperna, och topp ger bara cellhöjdens värde.
- Anropen görs i **UTC** (`timezone=GMT`, `timeformat=unixtime`). Omvandlingen till lokal tid med sommartid görs i core.
- **Ett anrop per ort × säsong**, från måndag v.40 − 2 dygn till söndag v.17 (cirka 15 i vikt). Totalt 800 anrop och 12 174 i vikt för 20 säsonger.
- En **viktbudget** sparas i `.cache/open-meteo/v1/usage.json` och håller anropen under 90 % av gränserna per minut, timme och dygn (`--max-weight`, standard 9 000/dygn), med minst 1 s mellan anrop. Tim- och dygnsgräns från servern stoppar körningen med exit 2, så att den kan köras igen senare från cachen.
- **Temperaturen hämtas i samma anrop** (`hourly=snowfall,temperature_2m`, tillägg 2026-12-04). Open-Meteo räknar upp till 10 variabler som ett anrop, så vikten är oförändrad. Med `era5_seamless` kommer temperaturen från ERA5-Land (~9 km) nedskalad till mäthöjden, och den är därmed bättre än snöfallet. Den ger veckans medeltemperatur och andelen **torrt puder**: puderdagar där snön föll vid högst −5 °C i snitt, viktat med snöfallet (`DRY_POWDER_MAX_C`). Dataformatet blev v2.
- **Den första hämtningen körs lokalt.** GitHub-hostade runners delar IP, och därmed kvoten, med andra. Den årliga uppdateringen (en ny säsong, cirka 620 i vikt) kan köras lokalt eller i CI, och det beslutet tas i driftsättningsuppgiften. Körs den i CI måste `.cache/` sparas mellan körningarna.

## Alternativ som övervägdes

- **`era5`.** Samma snöfall vid cellhöjden men grövre temperatur vid nedskalning. Inget skäl att välja den framför `era5_seamless`.
- **`best_match`.** Byter modell över tid, så serien blir ohomogen. Förkastad.
- **`elevation=nan` (cellhöjd).** Ignorerar att orter med dal långt under cellen får regn där. Mitthöjd är bättre för skidåkaren och kostar inget extra.
- **Ett anrop per ort för alla 20 säsonger.** Samma vikt (vikten räknas per dag), men ett avbrott eller fel kastar mer arbete och cachen blir grövre. Förkastad.

## Konsekvenser

- Byts modell eller mäthöjd ändras cachenyckeln och allt hämtas om (cirka 2 dygn).
- `measuredAt.gridElevation` i dataformatet blir lika med begärd höjd, eftersom Open-Meteo ekar den begärda höjden när `elevation` anges. Den verkliga cellhöjden syns bara med `elevation=nan` (tabellen ovan). Fältet ger alltså ingen information i v1, och kalibreringsrapporten kan inte jämföra höjderna. Att hämta cellhöjden separat är en möjlig förbättring.
- Tillägget av temperatur ändrade cachenyckeln, så de 498 säsonger som redan hämtats utan temperatur hämtades om.
- Nordiska orter får få puderdagar vid 15 cm i ERA5. Gränsen bestäms i T12 utifrån kalibreringsrapporten.
