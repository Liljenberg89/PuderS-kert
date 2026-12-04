import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { ResortDirectory } from "../components/ResortDirectory";
import "./not-found.css";

export function meta() {
  return [
    { title: "Sidan finns inte – PuderSäkert" },
    { name: "robots", content: "noindex" },
  ];
}

export default function NotFound() {
  return (
    <div className="page not-found">
      <p className="not-found__code" aria-hidden="true">
        404
      </p>
      <h1>Sidan finns inte</h1>
      <p>
        Den här sidan står inte i almanackan. Kanske stavades ortnamnet fel?
      </p>
      <p>
        <Link to="/">
          <ArrowLeft
            className="icon icon--inline"
            aria-hidden="true"
            strokeWidth={1.75}
          />{" "}
          Till startsidan
        </Link>
      </p>
      <ResortDirectory headingLevel={2} />
    </div>
  );
}
