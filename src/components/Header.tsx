import Link from "next/link";

export default function Header() {
  return (
    <header className="border-b border-black/5 bg-white">
      <div className="mx-auto max-w-content px-5 py-3">
        <Link href="/" className="inline-flex items-center" aria-label="Akce Fakta o klimatu">
          <img
            src="/logo-fakta.png"
            alt="Fakta o klimatu"
            className="h-14 w-auto sm:h-16"
          />
        </Link>
      </div>
    </header>
  );
}
