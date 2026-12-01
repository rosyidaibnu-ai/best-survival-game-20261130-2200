// Emberwild — tuning numbers, all in one place so the game can be balanced
// without hunting through the other files.
export const CONFIG = {
  world: { width: 3200, height: 2400 },
  view: { width: 1280, height: 720 },
  dayLengthSec: 240, // one full day/night cycle
  dayFraction: 0.62, // share of the cycle that is daylight
  player: {
    radius: 16,
    walkSpeed: 175,
    sprintSpeed: 265,
    maxHealth: 100,
    maxHunger: 100,
    hungerPerSecDay: 0.32,
    hungerPerSecNight: 0.55,
    hungerPerSecSprint: 0.25,
    starveDps: 2.2,
    attackRange: 78,
    attackDamage: 26,
    attackCooldownSec: 0.38,
    invulnerableSec: 0.9,
    gatherHits: { tree: 3, rock: 3, bush: 1, fiber: 1 },
  },
  gather: {
    tree: { wood: 3 },
    rock: { stone: 2 },
    bush: { berry: 3 },
    fiber: { fiber: 2 },
  },
  craft: {
    campfire: { wood: 5, stone: 3 },
    torch: { wood: 2, fiber: 1 },
    fence: { wood: 4 },
    meal: { berry: 3 },
  },
  food: { berryHunger: 16, mealHunger: 42, mealHealth: 8 },
  wolf: {
    radius: 18,
    speed: 132,
    speedNight: 148,
    health: 50,
    damage: 12,
    attackRange: 46,
    attackCooldownSec: 1.1,
    sightRange: 620,
    fireKeepAway: 150,
    spawnPerNight: 2,
    maxAlive: 8,
  },
  fire: { lightRadius: 190, torchRadius: 120, rainShrink: 0.82 },
  rain: { chancePerSec: 0.012, minDurationSec: 25, maxDurationSec: 70 },
  shots: { seed: 20261130, settleTicks: 90, fixedDt: 1 / 60 },
};
