import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  Document,
  Font,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type { EventDoc, RegistrationDoc } from "@/lib/types";
import { formatDateTimePlace } from "@/lib/utils";
import {
  ATTENDANCE_GDPR_TEXT,
  PROJECT_NAME,
  PROJECT_REG_NUMBER,
  PUBLICITY_IMAGE_URL,
} from "@/lib/constants";
import { DEJAVU_SANS_B64, DEJAVU_SANS_BOLD_B64, FAKTA_LOGO } from "@/lib/pdf/assets";

// Logo jako data URL stačí (Image data URL @react-pdf zvládá).
const faktaLogoDataUrl = FAKTA_LOGO;

// Fonty: @react-pdf v běhu App Hostingu (standalone) neumí načíst font z data URL
// ("Could not resolve font"). Zapíšeme proto base64 (zapečený v assets.ts) do
// /tmp a registrujeme přes reálnou cestu k souboru, kterou loader zvládá.
function writeFontToTmp(name: string, b64: string): string {
  const p = path.join(os.tmpdir(), name);
  fs.writeFileSync(p, Buffer.from(b64, "base64"));
  return p;
}

Font.register({
  family: "DejaVu",
  fonts: [
    { src: writeFontToTmp("DejaVuSans.ttf", DEJAVU_SANS_B64) },
    { src: writeFontToTmp("DejaVuSans-Bold.ttf", DEJAVU_SANS_BOLD_B64), fontWeight: 700 },
  ],
});

const BLUE = "#D6E4F0";
const BORDER = "#333333";

const s = StyleSheet.create({
  page: { fontFamily: "DejaVu", fontSize: 9, padding: 28, color: "#000" },
  title: { fontSize: 16, textAlign: "center", marginBottom: 10 },
  eventName: { fontSize: 12, textAlign: "center", marginBottom: 14 },
  bold: { fontWeight: 700 },

  // hlavičková tabulka
  metaTable: { borderWidth: 1, borderColor: BORDER, marginBottom: 16 },
  metaRow: { flexDirection: "row", borderBottomWidth: 1, borderColor: BORDER },
  metaRowLast: { flexDirection: "row" },
  metaLabel: {
    width: "32%",
    backgroundColor: BLUE,
    padding: 4,
    borderRightWidth: 1,
    borderColor: BORDER,
    fontWeight: 700,
  },
  metaValue: { width: "68%", padding: 4 },

  // tabulka účastníků
  table: { borderWidth: 1, borderColor: BORDER },
  thead: { flexDirection: "row", backgroundColor: BLUE },
  trow: { flexDirection: "row", borderTopWidth: 1, borderColor: BORDER, minHeight: 42 },
  cName: { width: "34%", padding: 4, borderRightWidth: 1, borderColor: BORDER },
  cAge: { width: "20%", padding: 4, borderRightWidth: 1, borderColor: BORDER },
  cEmail: { width: "28%", padding: 4, borderRightWidth: 1, borderColor: BORDER },
  cSign: { width: "18%", padding: 4 },
  th: { fontWeight: 700 },
  ageLine: { marginBottom: 1 },

  // patička
  gdpr: { fontSize: 7.5, fontStyle: "italic", marginTop: 16, lineHeight: 1.3 },
  confirmBand: { backgroundColor: BLUE, padding: 6, marginTop: 14 },
  signRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 14 },
  logos: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 24 },
  publicityImg: { height: 36, objectFit: "contain" },
  faktaLogo: { height: 28, objectFit: "contain" },
});

function ageCheckbox(category: 1 | 2 | 3, value: 1 | 2 | 3, label: string) {
  return (
    <Text style={s.ageLine}>
      {category === value ? "☒" : "☐"} {label}
    </Text>
  );
}

export function AttendanceSheet({
  event,
  participants,
  blankRows = 5,
}: {
  event: EventDoc;
  participants: RegistrationDoc[];
  blankRows?: number;
}) {
  const metaRows: [string, string][] = [
    ["Název projektu:", PROJECT_NAME],
    ["Registrační číslo:", PROJECT_REG_NUMBER],
    ["Druh a číslo výstupu:", event.outputTypeAndNumber ?? ""],
    ["Datum, čas a místo konání:", formatDateTimePlace(event)],
    ["Jméno lektora:", event.lecturers ?? ""],
  ];

  return (
    <Document>
      <Page size="A4" style={s.page} wrap>
        <Text style={s.title}>Prezenční listina</Text>
        <Text style={s.eventName}>
          Název akce: <Text style={s.bold}>{event.name}</Text>
        </Text>

        <View style={s.metaTable}>
          {metaRows.map(([label, value], i) => (
            <View key={i} style={i === metaRows.length - 1 ? s.metaRowLast : s.metaRow}>
              <Text style={s.metaLabel}>{label}</Text>
              <Text style={s.metaValue}>{value}</Text>
            </View>
          ))}
        </View>

        <View style={s.table}>
          <View style={s.thead}>
            <Text style={[s.cName, s.th]}>Jméno a příjmení *{"\n"}(HŮLKOVÝM PÍSMEM)</Text>
            <Text style={[s.cAge, s.th]}>Věk{"\n"}(ZAŠKRTNĚTE)</Text>
            <Text style={[s.cEmail, s.th]}>E-mail</Text>
            <Text style={[s.cSign, s.th]}>Podpis</Text>
          </View>

          {participants.map((p) => (
            <View key={p.id} style={s.trow} wrap={false}>
              <Text style={s.cName}>
                {`${p.firstName} ${p.lastName}`.toUpperCase()}
              </Text>
              <View style={s.cAge}>
                {ageCheckbox(p.ageCategory, 1, "15–29 let")}
                {ageCheckbox(p.ageCategory, 2, "30–64 let")}
                {ageCheckbox(p.ageCategory, 3, "65 a více let")}
              </View>
              <Text style={s.cEmail}>{p.email}</Text>
              <Text style={s.cSign}> </Text>
            </View>
          ))}

          {Array.from({ length: blankRows }).map((_, i) => (
            <View key={`blank-${i}`} style={s.trow} wrap={false}>
              <Text style={s.cName}> </Text>
              <View style={s.cAge}>
                <Text style={s.ageLine}>{"☐"} 15–29 let</Text>
                <Text style={s.ageLine}>{"☐"} 30–64 let</Text>
                <Text style={s.ageLine}>{"☐"} 65 a více let</Text>
              </View>
              <Text style={s.cEmail}> </Text>
              <Text style={s.cSign}> </Text>
            </View>
          ))}
        </View>

        <Text style={s.gdpr}>* {ATTENDANCE_GDPR_TEXT}</Text>

        <View style={s.confirmBand}>
          <Text style={s.bold}>Potvrzení uvedených údajů</Text>
        </View>
        <View style={s.signRow}>
          <Text>Datum: ……………………………………</Text>
          <Text>Podpis lektora: ………………………………………………………………….</Text>
        </View>

        <View style={s.logos}>
          <Image src={PUBLICITY_IMAGE_URL} style={s.publicityImg} />
          <Image src={faktaLogoDataUrl} style={s.faktaLogo} />
        </View>
      </Page>
    </Document>
  );
}
