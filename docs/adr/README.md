# Arkitekturbeslut (ADR)

Varje fil här dokumenterar ett beslut som är svårt eller dyrt att ändra senare: varför vi valde som vi gjorde och vad vi valde bort.

- Skapa en ny med `/write-adr <titel>` i Claude Code.
- Numreras löpande: `0001-…`, `0002-…`. Ändra inte gamla beslut. Ersätt dem med en ny ADR och markera den gamla som ersatt.
- Håll varje ADR kort: kontext, beslut, alternativ, konsekvenser.

| Nr                                                | Beslut                                                                                 | Status     |
| ------------------------------------------------- | -------------------------------------------------------------------------------------- | ---------- |
| [0001](0001-statisk-sajt-med-forberaknad-data.md) | Statisk sajt med förberäknad data i stället för Express-backend och MongoDB            | accepterad |
| [0002](0002-open-meteo-hamtning.md)               | Open-Meteo-hämtning: modell era5_seamless, UTC, ett anrop per ort × säsong, viktbudget | accepterad |
