import Picker from "@/app/corporate-v2/tools/Picker";

/* Dev-only: the corporate v2 front door, the tool picker. Middleware 404s
 * /dev in production. */
export default function CorporateV2Home() {
  return <Picker />;
}
