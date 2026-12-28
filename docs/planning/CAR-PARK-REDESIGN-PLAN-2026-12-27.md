# Car Park: a real street full of real vehicles (plan, 2026-12-27)

Developer 2026-12-27: "Design the parking game properly and add more different types of vehicles, not only cars. So plan for it and give codex assets for the required assets."

Art: `CAR-PARK-CODEX-PROMPTS-2026-12-27.md`. Status: **built 2026-12-27** (with the optional second sheet: 39 vehicles). Details: REFERENCE "Car Park redesign".

## 1. What is wrong today

| Seen on the screens and in the code | Why it looks poor |
|---|---|
| One car body in 8 colours. The "van" is that car stretched to 3 cells, the "bus" stretched to 4 | 20 pictures, really one vehicle |
| An empty brown field, no bays | It does not read as a car park |
| Wide screens: the top of the picture is a hedge and a café wall | Cars drive off through the flowers |
| Wide screens: the lot stays upright | Small vehicles with empty ground left and right |
| A blocked car only shakes | The player is not shown WHICH vehicle is in the way |
| A towed car drives out through the others | It looks like a bug |
| Small white arrows, weak on white vehicles | Hard to read on a phone |
| Emoji, the same help line always on screen, a tow truck icon as thin as a pencil | Older than the game's present look |

What works and stays: one tap, no clock, three hearts, "Try again" is the same lot, every lot can always be solved.

## 2. The vehicles: 31, in their true sizes

One cell is about 2 metres, so every vehicle has the length it has in real life.

| Cells | Vehicles |
|---|---|
| **1 (new size)** | pizza scooter, red moped, motorbike, touring motorbike, quad bike, cargo bike, ice cream tricycle |
| **2** | taxi, city car, family estate with luggage, open convertible, jeep, pickup with vegetables, silver saloon*, white electric car* |
| **3** | bakery van, ice cream van, ambulance, food truck, camper van, vegetable truck, flower van, builder's van with ladders* |
| **4** | city bus, school bus, open-top tour bus, fire engine, removal lorry, milk tanker, hay lorry, long limousine |

\* the neighbour's (white and grey, as now). That is 7 + 8 + 8 + 8 = 31. A second sheet of eight cars comes last and is optional (police car, classic car, beach buggy ...).

**When they appear.** From the first lot (Level 12): bikes, cars and one van, because that is the first impression. From Level 22 all vans; from Level 45 buses and lorries.

**Every day has a theme**, picked by the day's seed, which only decides WHICH vehicles come: *Market day* (pickup, vegetable truck, hay lorry), *School run* (school bus, estates, bikes), *Weekend trip* (camper, convertible, motorbikes), *Moving day* (removal lorry, builder's van), *City rush* (taxis, bus, scooters). The name stands in the header. Five different looks from the same rules.

## 3. How it plays

1. **Drive out:** a short pull-away, then speed. A scooter zips, a bus is heavier. Dust behind it.
2. **Blocked:** it rolls forward to the vehicle in its way, bumps it, rolls back; **the one in the way lights up**. So a mistake teaches.
3. **Tow:** a crane hook lifts the vehicle, it grows a little, its shadow slides away under it, and it floats off OVER the others. Same rule and price (one star).
4. **Emergency vehicle (new, the only new rule):** from Level 22 a lot may hold an ambulance or fire engine with its blue light on, and the header says **"Ambulance out early: one honk forgiven"**. A counter shows how many vehicles may still leave before it. In time: a golden heart that takes the next honk, or gives back a lost one. Too late: nothing is lost. It gives the player a goal beside "clear everything", and it can only help.
   - The counter is what must leave before it, plus two, so it is always possible (QA proves it on every lot).
5. **The last vehicle** leaves with a small honk-honk goodbye, then the result card.

Not planned: a clock, vehicles that turn corners, two-lane-wide lorries, new money. Stars, Hype, badges, the ads and the required first play stay exactly as they are.

## 4. How it looks

- **The street:** the same open road you kept, cars can leave on all four sides, but painted properly: warm grey asphalt, a road round it, a corner of café terrace, flowers and lamps only in the four corners. One tall and one wide picture.
- **Parking bays drawn by the game** under the vehicles, so they always fit the lot. A few leaves and drain covers on free ground.
- **Wide screens turn the lot on its side** (9 across and 6 down instead of 6 and 9): by my sums vehicles grow about a fifth on a phone held sideways and about a third on a computer. The same puzzle, mirrored along its diagonal.
- **Arrows:** larger, white with a dark edge, on the front of the vehicle. Headlights and windscreen are always at the front.
- **Shadows drawn by the game**, always to the same side, however a vehicle is turned.
- **Header and buttons in the kit's look:** theme name, hearts beside the neighbour's face, "9 left", a real tow button. The help line goes away after the first lot; the ? guide stays and gets the new vehicles.
- Sounds: pull-away, scooter, heavy engine, bump, short siren. Recorded and licensed only, with credits.

## 5. How it is built

| Part | Where |
|---|---|
| `kind` on each vehicle (looks), the 1-cell size, themes, the emergency rule and its counter | `business/carPark.ts` |
| Sizes per tier: a bike among the cars; the number of vehicles, free ones and chain length stay the tier's | `CAR_PARK_TIERS` |
| Turning the lot for wide windows (view only) | `CarParkGame.tsx` |
| Movement, bump, lift, bays, shadows: CSS transforms only, plain steps with Reduced motion | `CarParkGame.tsx`, a small scoped stylesheet |
| Cutting the sheets | `scripts/make-car-park-assets.py` |
| Guide pictures, `REFERENCE.md`, credits | with the build |

No save changes: a lot is made from the day's seed. A lot open during the update is simply a new lot.

**Guards.** `car-park-qa`: every level's lots solvable, targets still hit with 1-cell vehicles, still built in well under a second, the turned lot has the same solution, the emergency counter always possible, every kind has its picture. `carpark.mjs`: drive, bump and highlight, tow, golden heart, wide lot, 320 px (a bike's touch area at least 48 px even where the cell is smaller). `carparktow`, `gameads`, `gameguides`, `aspectgames`, `designaudit` again.

## 6. Order of work

1. **No art needed:** bump with highlight, tow lift, bays, arrows, the turned lot, kit header, no emoji.
2. **Vehicles:** the sheets cut in, the 1-cell size, themes.
3. **Emergency vehicle and golden heart.**
4. Street pictures, sounds, guide, all tests.
5. The developer plays it on a phone; the numbers are tuned after that.

**The risk:** 1-cell bikes block less, so lots could get easier. The free-vehicle and chain targets are measured on every level before it goes in; if they slip, bikes become rarer.
