import Link from "next/link";
import { ORGANIZATION } from "@/config/organizace";

export default function Header() {
  return (
    <header className="border-b border-black/5 bg-white">
      <div className="mx-auto max-w-content px-5 py-3">
        <Link href="/" className="inline-flex items-center" aria-label={ORGANIZATION.texts.homeHeading}>
          <img
            src={ORGANIZATION.logo.src}
            alt={ORGANIZATION.logo.alt}
            className="h-14 w-auto sm:h-16"
          />
        </Link>
      </div>
    </header>
  );
}
