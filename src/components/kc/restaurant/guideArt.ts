/** Which painted picture a guide step shows (restaurant/GuideHero.tsx). Names are `Art` names: "<sheet>/<slug>" or "biz:<sheet>/<slug>". */

/** The fridge the step offers, by the fridge the player has now (the step's id names the present one). */
const NEXT_FRIDGE: Readonly<Record<string, string>> = {
  "basic-refrigerator": "biz:fridges/commercial",
  "commercial-refrigerator": "biz:fridges/professional",
};

const ART: Readonly<Record<string, string>> = {
  "floor-machine": "biz:icons-a/second-floor",
  "floor-machine2": "biz:icons-a/second-floor",
  blacksmith: "icons-c/anvil",
  "staff-first": "icons-c/staff",
  supplier: "biz:icons-a/wholesale-truck",
  achievements: "icons-a/gift",
  "achievements-intro": "icons-a/trophy-laurel",
};

export function guideArt(stepId: string): string {
  const [kind = "", id = ""] = stepId.split(":");
  if (kind === "knife") return `knives/${id}`;
  if (kind === "board") return `boards/${id}`;
  if (kind === "fridge") return NEXT_FRIDGE[id] ?? "biz:fridges/professional";
  if (kind === "rank") return "icons-a/trophy-laurel";
  return ART[kind] ?? "icons-a/target";
}
