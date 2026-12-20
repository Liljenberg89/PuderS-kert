# Drift

<!--
  Projektets egen fil, från samma-skrot. Skrivs aldrig över vid uppdatering.
  Fyll i varje avsnitt innan projektet får sin första riktiga användare.
  Hemligheter skrivs aldrig här, bara var de finns.
-->

## Miljöer

| Miljö      | Adress                | Databas                          | Deployas när            |
| ---------- | --------------------- | -------------------------------- | ----------------------- |
| lokalt     | http://localhost:5173 | Docker (`docker compose up -d`)  | –                       |
| produktion | _…_                   | _t.ex. MongoDB Atlas, kluster …_ | _t.ex. merge till main_ |

## Hosting och deploy

- **Hosting:** _var appen körs och varför (gärna en ADR)._
- **Deploy:** _vilket kommando eller flöde, och vem som får göra det._
- **Rollback:** _hur förra versionen tas tillbaka, och hur lång tid det tar._

## Miljövariabler och hemligheter

Alla variabler står i `.env.example`. Här står var produktionsvärdena förvaras (t.ex. hostingens secrets) och vem som har åtkomst.

## Backup och återställning

- **Backup:** _hur ofta, var den sparas och hur länge._
- **Senast provad återställning:** _datum, och hur lång tid den tog._

## Felövervakning och loggar

- **Fel:** _verktyg (t.ex. Sentry) och vem som får larmen._
- **Loggar:** _var de finns och hur länge de sparas._ Inga personuppgifter i loggarna.

## Personuppgifter

| Uppgift  | Varför den behövs | Lagringstid            | Raderas hur     |
| -------- | ----------------- | ---------------------- | --------------- |
| _e-post_ | _inloggning_      | _tills kontot raderas_ | _kontoradering_ |

- **Export och radering:** _endpoints eller rutin._
- **Personuppgiftsbiträden:** _tjänster som får uppgifterna, t.ex. e-post och hosting._
- **Cookies och samtycke:** _vilka cookies som sätts, och om något kräver samtycke._
