// Measures the serialised size of a finished-campaign save against the YouTube limits (Stability: saves MUST be under 3 MiB, SHOULD be under 500 KiB).
// Run: npx tsx scripts/save-size-probe.mts   (a probe, not a pass/fail suite: it prints the sizes and exits 1 only over the limits)
import { SCENARIOS, runScenario } from "./economy-final-sim.mts";

const bytes = (o: unknown) => Buffer.byteLength(JSON.stringify(o), "utf8");
let worst = 0;
for (const sc of SCENARIOS) {
  const r = runScenario(sc);
  const total = bytes(r.save);
  worst = Math.max(worst, total);
  const parts = Object.entries(r.save as unknown as Record<string, unknown>)
    .map(([k, v]) => [k, bytes(v)] as const)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([k, n]) => `${k} ${(n / 1024).toFixed(1)} KiB`)
    .join(", ");
  console.log(`${sc.key}: ${(total / 1024).toFixed(1)} KiB  (largest: ${parts})`);
}
// Which business sections are the biggest, and whether any grows without a cap (one more simulated year of days is not played here, so the caps are read from the sizes).
{
  const r = runScenario(SCENARIOS[2]!);
  const biz = (r.save as unknown as { business: Record<string, unknown> }).business;
  const top = Object.entries(biz)
    .map(([k, v]) => [k, bytes(v)] as const)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([k, n]) => `${k} ${(n / 1024).toFixed(1)}`)
    .join(", ");
  console.log(`business (KiB): ${top}`);
}
console.log(`worst ${(worst / 1024).toFixed(1)} KiB; SHOULD 500 KiB, MUST 3072 KiB`);
process.exit(worst > 500 * 1024 ? 1 : 0);
