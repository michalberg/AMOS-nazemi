import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DEJAVU_SANS_B64, DEJAVU_SANS_BOLD_B64 } from "@/lib/pdf/assets";

// Registrace fontu DejaVu na KONKRÉTNÍ instanci FontStore (Font) – tu musí předat
// volající ze stejného dynamického import()u @react-pdf/renderer, jaký použije pro
// renderToBuffer. Jinak (statický import) Next v standalone buildu rozdělí import
// na dvě instance FontStore a render font nevidí ("Could not resolve font").
// @react-pdf neumí načíst font z data URL, proto zapečený base64 zapisujeme do /tmp
// a registrujeme přes cestu k souboru.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FontStore = { register: (data: any) => void };

let registered = false;

function writeFontToTmp(name: string, b64: string): string {
  const p = path.join(os.tmpdir(), name);
  fs.writeFileSync(p, Buffer.from(b64, "base64"));
  return p;
}

export function registerPdfFontsOn(Font: FontStore): void {
  if (registered) return;
  Font.register({
    family: "DejaVu",
    fonts: [
      { src: writeFontToTmp("DejaVuSans.ttf", DEJAVU_SANS_B64) },
      { src: writeFontToTmp("DejaVuSans-Bold.ttf", DEJAVU_SANS_BOLD_B64), fontWeight: 700 },
    ],
  });
  registered = true;
}
