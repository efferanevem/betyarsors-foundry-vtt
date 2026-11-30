import { SYSTEM_ID, BETYARSORS } from "../config.mjs";

/**
 * Lovak: önálló Ló szereplők, amelyek a Karakter/NJK lapjára húzva hozzá kapcsolódnak (system.horses = UUID-ok).
 * A lovas lapján a ló kártyája jelenik meg; az ott átírt mezők a Ló szereplőt módosítják (összekötve).
 *
 *   - Világbeli lovat ráhúzva: csak a hivatkozás kerül a lapra. (Mesélő húzza → a lovas tulajdonosai a ló
 *     tulajdonosai is lesznek, hogy a játékos is állíthassa.)
 *   - Compendiumból húzva: előbb a ló bekerül a világba (a lovas tulajdonosainak jogaival), azután kapcsolódik.
 *     Ha a játékos nem hozhat létre szereplőt, a kérést socketen az aktív Mesélő hajtja végre.
 */

const SOCKET = `system.${SYSTEM_ID}`;
const L = (key) => game.i18n.localize(key);

export const HORSE_TYPE = "Lo";

/** A lovas tulajdonosai (OWNER szint) → a ló jogosultságai ezekkel kiegészítve. */
function ownershipWith(horseOwnership, rider) {
  const ownership = { ...horseOwnership };
  for (const [userId, level] of Object.entries(rider.ownership ?? {})) {
    if (userId === "default") continue;
    if ((ownership[userId] ?? 0) < level) ownership[userId] = level;
  }
  return ownership;
}

/** Világbeli ló létrehozása compendiumbeli (vagy egyéb) ló adataiból, a lovas jogosultságaival. */
async function createWorldHorse(source, rider) {
  const data = source.pack ? game.actors.fromCompendium(source) : source.toObject();
  delete data._id;
  data.folder = null;
  data.ownership = ownershipWith({ default: 0 }, rider);
  return Actor.implementation.create(data);
}

async function addLink(rider, horse) {
  const horses = rider.system.horses ?? [];
  if (horses.includes(horse.uuid)) return;
  await rider.update({ "system.horses": [...horses, horse.uuid] });
}

/**
 * Ló hozzákapcsolása a lovashoz (Karakter/NJK). Compendiumbeli lónál előbb világbeli másolat készül.
 * @returns {Promise<Actor|null>} a hozzákapcsolt (világbeli) ló
 */
export async function linkHorse(rider, horse) {
  if (!rider || horse?.type !== HORSE_TYPE) return null;
  if (!horse.pack && rider.system.horses?.includes(horse.uuid)) {
    ui.notifications.info(game.i18n.format("BETYARSORS.Horse.AlreadyLinked", { name: horse.name }));
    return horse;
  }

  // Compendiumbeli lovas (pl. a Mesélő szerkeszti a compendiumot): a compendiumbeli lóra hivatkozik;
  // a világba importáláskor a ló is átkerül (localizeCompendiumHorses).
  if (rider.pack && horse.pack) {
    await addLink(rider, horse);
    return horse;
  }

  if (horse.pack) {
    if (!game.user.can("ACTOR_CREATE")) {
      if (!game.users.activeGM) {
        ui.notifications.warn(L("BETYARSORS.Horse.NeedsGM"));
        return null;
      }
      game.socket.emit(SOCKET, { action: "linkHorse", riderUuid: rider.uuid, horseUuid: horse.uuid });
      return null;
    }
    const created = await createWorldHorse(horse, rider);
    if (!created) return null;
    await addLink(rider, created);
    return created;
  }

  // Világbeli ló: a Mesélő a lovas tulajdonosainak is jogot ad rá.
  if (game.user.isGM) {
    const ownership = ownershipWith(horse.ownership, rider);
    if (!foundry.utils.objectsEqual(ownership, horse.ownership)) await horse.update({ ownership });
  }
  await addLink(rider, horse);
  return horse;
}

/** Hivatkozás eltávolítása (a ló szereplő megmarad). */
export async function unlinkHorse(rider, uuid) {
  const horses = (rider.system.horses ?? []).filter((u) => u !== uuid);
  await rider.update({ "system.horses": horses });
}

const isHorseDoc = (doc) => doc?.documentName === "Actor" && doc.type === HORSE_TYPE;

/**
 * A lovashoz kapcsolt lovak (a már nem létező hivatkozásnál horse = null). Szinkron: a compendiumbeli lovak
 * csak akkor jönnek vissza, ha már be vannak töltve – a laphoz a resolveHorses kell.
 */
export function linkedHorses(rider) {
  return (rider?.system?.horses ?? []).map((uuid) => {
    const horse = fromUuidSync(uuid, { strict: false });
    return { uuid, horse: isHorseDoc(horse) ? horse : null };
  });
}

/** Mint a linkedHorses, de a compendiumbeli lovakat is betölti (pl. compendiumbeli NJK lapjához). */
export async function resolveHorses(rider) {
  return Promise.all((rider?.system?.horses ?? []).map(async (uuid) => {
    const horse = await fromUuid(uuid).catch(() => null);
    return { uuid, horse: isHorseDoc(horse) ? horse : null };
  }));
}

/**
 * A világba került lovas (pl. compendiumból importált NJK) compendiumbeli lovai helyett világbeli másolatok
 * készülnek, és a lovas azokhoz kapcsolódik (a compendiumbeli ló zárolt, nem állítható).
 */
async function localizeCompendiumHorses(rider) {
  const horses = [...rider.system.horses];
  let changed = false;
  for (const [index, uuid] of horses.entries()) {
    if (!uuid.startsWith("Compendium.")) continue;
    const source = await fromUuid(uuid).catch(() => null);
    if (!isHorseDoc(source)) continue;
    const created = await createWorldHorse(source, rider);
    if (!created) continue;
    horses[index] = created.uuid;
    changed = true;
  }
  if (changed) await rider.update({ "system.horses": horses });
}

/** Felszereléskocka címkék: "Lovaglás +1d6". */
export function horseGearTags(horse) {
  const dice = horse.system.skillGearDice ?? {};
  return Object.entries({ ...BETYARSORS.skills, ...BETYARSORS.combatSkills })
    .filter(([key]) => dice[key] > 0)
    .map(([key, def]) => ({ label: L(def.label), dice: dice[key] }));
}

/**
 * A ló kártya sablonadatai (templates/actor/parts/horse-card.hbs).
 * @param {Actor} horse
 * @param {object} options
 * @param {string} [options.prefix]  mezőnév előtag ("" a ló saját lapján, "horses.<i>." a lovas lapján)
 * @param {boolean} [options.linked] a lovas lapján jelenik-e meg (megnyitás / leválasztás gombok)
 */
export function horseCardContext(horse, { prefix = "", linked = false } = {}) {
  const s = horse.system;
  return {
    uuid: horse.uuid,
    name: horse.name,
    img: horse.img,
    system: s,
    prefix,
    linked,
    disabled: !horse.isOwner || !!horse.pack, // compendiumbeli ló: csak megtekintés
    multilineBonuses: /[\r\n]/.test(s.bonuses),
    gearTags: horseGearTags(horse),
    health: BETYARSORS.horseHealth.map((label, value) => ({ value, label: L(label), isChecked: value === s.health })),
    exhaustion: BETYARSORS.horseExhaustion.map((label, value) => ({ value, label: L(label), isChecked: value === s.exhaustion }))
  };
}

/** A lovas lapjának űrlapjáról érkező ló mezők ("horses.<i>.…") → a lovak frissítése (csak ami változott). */
export function updateHorsesFromForm(rider, horsesData) {
  const links = linkedHorses(rider);
  for (const [index, data] of Object.entries(horsesData ?? {})) {
    const horse = links[Number(index)]?.horse;
    if (!horse?.isOwner) continue;
    const changes = {};
    for (const [path, value] of Object.entries(foundry.utils.flattenObject(data))) {
      if (String(foundry.utils.getProperty(horse, path) ?? "") !== String(value ?? "")) changes[path] = value;
    }
    if (!foundry.utils.isEmpty(changes)) horse.update(changes);
  }
}

/** Nyitott lovas lapok újrarajzolása, ha egy hozzájuk kapcsolt ló változott vagy törlődött. */
function refreshRiderSheets(horse) {
  if (horse.type !== HORSE_TYPE) return;
  for (const app of foundry.applications.instances.values()) {
    if (app.rendered && app.document?.system?.horses?.includes(horse.uuid)) app.render();
  }
}

/**
 * init: lovas lapok frissítése + socket (a játékos által compendiumból húzott lovat az aktív Mesélő hozza
 * létre és kapcsolja) + új Ló szereplő alapbeállításai.
 */
export function registerHorses() {
  Hooks.on("updateActor", refreshRiderSheets);
  Hooks.on("deleteActor", refreshRiderSheets);
  // Compendiumból importált lovas (pl. lovas NJK): a lovai is a világba kerülnek (a létrehozó kliensén).
  Hooks.on("createActor", (actor, options, userId) => {
    if (userId !== game.user.id || actor.pack || options.pack) return;
    if (actor.system?.horses?.some((uuid) => uuid.startsWith("Compendium."))) localizeCompendiumHorses(actor);
  });
  Hooks.on("preCreateActor", (actor, data) => {
    if (actor.type !== HORSE_TYPE || data.img) return;
    actor.updateSource({ img: "icons/svg/pawprint.svg", "prototypeToken.texture.src": "icons/svg/pawprint.svg" });
  });
  game.socket.on(SOCKET, async (data) => {
    if (data?.action !== "linkHorse" || !game.user.isActiveGM) return;
    const [rider, horse] = await Promise.all([fromUuid(data.riderUuid), fromUuid(data.horseUuid)]);
    await linkHorse(rider, horse);
  });
}

/**
 * ready (Mesélő): a régi, lapra írt ló adatokból (system.horse) Ló szereplő készül, és a karakterhez kapcsolódik.
 * Egyszeri: utána a régi mezők alaphelyzetbe kerülnek.
 */
export async function migrateLegacyHorses() {
  if (!game.user.isActiveGM) return;
  for (const actor of game.actors.filter((a) => a.type === "Karakter")) {
    const old = actor.system.horse;
    if (!old || !(old.name || old.breed || old.bonuses || old.health || old.exhaustion)) continue;
    const created = await Actor.implementation.create({
      name: old.name || `${actor.name} – ${L("BETYARSORS.Label.Horse")}`,
      type: HORSE_TYPE,
      img: "icons/svg/pawprint.svg",
      ownership: ownershipWith({ default: 0 }, actor),
      system: { breed: old.breed, bonuses: old.bonuses, health: old.health, exhaustion: old.exhaustion }
    });
    if (!created) continue;
    await actor.update({
      "system.horses": [...(actor.system.horses ?? []), created.uuid],
      "system.horse": { name: "", breed: "", bonuses: "", health: 0, exhaustion: 0 }
    });
    console.log(`Betyársors | Ló átállítva: ${actor.name} → ${created.name}`);
  }
}
