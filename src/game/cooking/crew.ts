/**
 * THE CREW AT THE STOVE (developer 2026-12-31: "these chefs and other staffs doesn't have any role"). Who on the team stands beside the player while a dish cooks, and what
 * each of them really does there:
 *  - the Line Cook: raw food cooks faster;
 *  - the Head Chef: golden food stays golden longer;
 *  - the specialist chef of the dish's own cuisine: nothing burns.
 * It is help with time only, like the rest of the stove: never the knife grade, pay or stock, and nobody has to be there for a dish to be cooked. Pure.
 */
import type { SaveData } from "../SaveManager";
import { BUSINESS_STAFF_CATALOG } from "../business/businessStaff";
import { specialistCharacter } from "../chefs/chefDefinitions";
import { CUISINES } from "../restaurant/restaurantProgression";
import { getSpecialist, restaurantStaffOf } from "../restaurant/staffRequirements";
import type { CookHelp } from "./cookLine";

export type CrewMember = { id: string; name: string; does: string };

export const CREW_DOES = {
  "line-cook": "Food cooks faster",
  "head-chef": "Food stays golden longer",
  specialist: "Nothing burns",
} as const;

/** Everybody on this team who works at the stove (role and specialist ids). */
export function kitchenCrewOf(save: SaveData): string[] {
  const roles = save.business.staff.hiredRoles;
  return [
    ...(["line-cook", "head-chef"] as const).filter((r) => roles.includes(r)),
    ...restaurantStaffOf(save).specialists,
  ];
}

/** Which of them stand at the stove for a dish of `cuisineId`: a specialist only for the own cuisine. */
export function crewFor(team: readonly string[], cuisineId: string | null): CrewMember[] {
  const own = CUISINES.find((c) => cuisineId !== null && c.cuisineIds.includes(cuisineId))
    ?.specialist?.id;
  return team.flatMap((id): CrewMember[] => {
    if (id === "line-cook" || id === "head-chef")
      return [{ id, name: BUSINESS_STAFF_CATALOG[id].name, does: CREW_DOES[id] }];
    if (id !== own || !getSpecialist(id)) return [];
    return [
      {
        id,
        name: specialistCharacter(id)?.name ?? getSpecialist(id)!.title,
        does: CREW_DOES.specialist,
      },
    ];
  });
}

export const helpOf = (crew: readonly CrewMember[]): CookHelp => ({
  quick: crew.some((m) => m.id === "line-cook"),
  calm: crew.some((m) => m.id === "head-chef"),
  noBurn: crew.some((m) => !!getSpecialist(m.id)),
});
