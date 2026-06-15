import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Font } from "@react-pdf/renderer";
import { DEJAVU_SANS_B64, DEJAVU_SANS_BOLD_B64 } from "@/lib/pdf/assets";

// Registrace fontu DejaVu pro PDF. Voláme až z route handleru těsně před
// renderToBuffer – na úrovni modulu (AttendanceSheet) se v App Hosting standalone
// buildu registrace nepropsala do FontStore instance, kterou používá render
// (chyba "Could not resolve font for DejaVu, fontWeight 400"). Base64 fontů je
// zapečený v assets.ts; @react-pdf neumí načíst font z data URL, proto ho
// zapisujeme do /tmp a registrujeme přes reálnou cestu k souboru.
let registered = false;

function writeFontToTmp(name: string, b64: string): string {
  const p = path.join(os.tmpdir(), name);
  fs.writeFileSync(p, Buffer.from(b64, "base64"));
  return p;
}

export function registerPdfFonts(): void {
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
