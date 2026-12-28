import HomeHolo from "@/app/components/home-holo/HomeHolo";

/* Dev-only LAB: the homepage with the "laptop in the photograph" hero.
 * Middleware 404s /dev in production. Compare against /. */
export default function HeroDeskLab() {
  return <HomeHolo desk />;
}
