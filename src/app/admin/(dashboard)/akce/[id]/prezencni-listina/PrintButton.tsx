"use client";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print rounded-lg bg-accent px-4 py-2 text-sm font-bold text-white hover:bg-accent/90"
    >
      Tisk / Uložit jako PDF
    </button>
  );
}
