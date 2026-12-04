import { resorts } from "@pudersakert/core";

export function meta() {
  return [
    { title: "PuderSäkert – vilken vecka ger oftast puder?" },
    {
      name: "description",
      content:
        "Se vilka veckor som oftast ger puder på 40 skidorter i Norden och Alperna, baserat på 20 års väderdata.",
    },
  ];
}

export default function Home() {
  return (
    <div className="page">
      <h1>Vilken vecka ger oftast puder?</h1>
      <ul>
        {resorts.map((resort) => (
          <li key={resort.id}>{resort.name}</li>
        ))}
      </ul>
    </div>
  );
}
