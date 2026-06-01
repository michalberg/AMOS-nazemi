import {
  PROJECT_NAME,
  PROJECT_REG_NUMBER,
  PROJECT_INFO_URL,
  PUBLICITY_IMAGE_URL,
  PUBLICITY_TEXT,
} from "@/lib/constants";

export default function OpjakPublicity() {
  return (
    <section className="mt-12 border-t border-black/10 pt-8 text-sm text-muted">
      <div className="flex flex-col items-center text-center gap-3">
        <img
          src={PUBLICITY_IMAGE_URL}
          alt="Spolufinancováno Evropskou unií a MŠMT"
          className="h-16 w-auto"
        />
        <p className="font-medium text-ink">{PUBLICITY_TEXT}</p>
      </div>
      <p className="mt-4 leading-relaxed">
        Účast je určena pro širokou veřejnost a účast na akci je zdarma. Koná se v
        rámci projektu <strong>{PROJECT_NAME}</strong>, registrační číslo{" "}
        {PROJECT_REG_NUMBER}. Více informací na{" "}
        <a
          href={PROJECT_INFO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent underline"
        >
          {PROJECT_INFO_URL}
        </a>
        .
      </p>
    </section>
  );
}
