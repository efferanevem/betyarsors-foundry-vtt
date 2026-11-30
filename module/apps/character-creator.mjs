import { SYSTEM_ID, SYSTEM_PATH, BETYARSORS } from "../config.mjs";
import { ATTRIBUTE_DICE, COMBAT_POINTS, ORIGINS, PROFESSIONS, STARTING_HORSE } from "../data/character-creation.mjs";
import { linkHorse } from "../util/horse.mjs";

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;
const L = (key) => game.i18n.localize(key);
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));

const STEPS = ["intro", "attributes", "origin", "profession", "combat", "summary"];
/** Ezekből a darabszám összeadódik, ha a Származás és a Hivatás is adja; a többi tárgy csak egyszer kerül fel. */
const STACKING = new Set(["Egynapi útravaló", "Lőpor és lövedék"]);
const stripHTML = (html) => String(html ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

/**
 * Karakterkészítő varázsló (Karakterek fejezet): első szintű karakter összeállítása lépésenként.
 * A végén a karakterlapot alaphelyzetbe állítja, és a választások szerint tölti fel:
 * Alaptulajdonságok, Jártasságok (Származás + Hivatás összege), Harci Jártasságok, Fortélyok, kezdőfelszerelés, pénz.
 */
export class BetyarsorsCharacterCreator extends HandlebarsApplicationMixin(ApplicationV2) {
  constructor(actor, options = {}) {
    super(options);
    this.actor = actor;
    this.draft = {
      step: 0,
      name: actor.name,
      attributes: Object.fromEntries(Object.keys(BETYARSORS.attributes).map((key) => [key, null])),
      origin: null,
      profession: null,
      fortely: null,
      choices: {},
      combat: Object.fromEntries(Object.keys(BETYARSORS.combatSkills).map((key) => [key, 0])),
      horse: false
    };
  }

  static DEFAULT_OPTIONS = {
    classes: ["betyarsors", "character-creator", "themed", "theme-light"],
    window: { title: "BETYARSORS.CharCreate.Title", icon: "fa-solid fa-user-plus", resizable: true },
    position: { width: 820, height: 720 },
    actions: {
      next: BetyarsorsCharacterCreator.#onNext,
      back: BetyarsorsCharacterCreator.#onBack,
      goto: BetyarsorsCharacterCreator.#onGoto,
      pickOrigin: BetyarsorsCharacterCreator.#onPickOrigin,
      pickProfession: BetyarsorsCharacterCreator.#onPickProfession,
      pickFortely: BetyarsorsCharacterCreator.#onPickFortely,
      combatStep: BetyarsorsCharacterCreator.#onCombatStep,
      finish: BetyarsorsCharacterCreator.#onFinish
    }
  };

  static PARTS = {
    body: { template: `${SYSTEM_PATH}/templates/app/character-creator.hbs`, scrollable: [".cc-content"] }
  };

  get title() {
    return `${L("BETYARSORS.CharCreate.Title")}: ${this.actor.name}`;
  }

  /* -------------------------------------------- */
  /*  Compendium-adatok                           */
  /* -------------------------------------------- */

  /** Felszerelés és Fortélyok név szerint (egyszer töltjük be). */
  async #loadCatalogs() {
    if (this.catalog) return;
    const load = async (name) => (await game.packs.get(`${SYSTEM_ID}.${name}`)?.getDocuments()) ?? [];
    this.catalog = new Map();
    // A Lovak compendium Ló szereplőket tartalmaz (a kezdőló): ezekből nem tárgy, hanem hozzákapcsolt ló lesz.
    for (const doc of [...(await load("felszerelesek")), ...(await load("allatok")), ...(await load("lovak"))]) this.catalog.set(doc.name, doc);
    this.fortelyok = new Map((await load("fortelyok")).map((doc) => [doc.name, doc]));
  }

  /**
   * Egy felszereléslista feloldása a választásokkal: [{ name, label, qty }].
   * name = a compendium tétele, label = a könyv kezdőfelszerelésében szereplő név (ezzel kerül a karakterre).
   */
  #resolveGear(list, prefix) {
    const out = [];
    const add = (entry) => out.push(typeof entry === "string"
      ? { name: entry, label: entry, qty: 1 }
      : { name: entry.name, label: entry.as ?? entry.name, qty: entry.qty ?? 1 });
    for (const entry of list ?? []) {
      if (entry.choose) entry.options[this.draft.choices[`${prefix}:${entry.choose}`] ?? 0].items.forEach(add);
      else add(entry);
    }
    return out;
  }

  /** A kész karakter összes felszerelése (Származás + Hivatás + kezdőló), összevonva. */
  #allGear() {
    const origin = ORIGINS[this.draft.origin];
    const profession = PROFESSIONS[this.draft.profession];
    const list = [...this.#resolveGear(origin?.gear, "o"), ...this.#resolveGear(profession?.gear, "p")];
    if (this.draft.horse) list.push({ name: STARTING_HORSE, label: STARTING_HORSE, qty: 1 });
    const merged = new Map();
    for (const entry of list) {
      const prev = merged.get(entry.label);
      if (!prev) merged.set(entry.label, { ...entry });
      else if (STACKING.has(entry.name)) prev.qty += entry.qty;
    }
    return [...merged.values()];
  }

  /** Jártasságok: a Származás és a Hivatás értékei összeadódnak (legfeljebb 5). */
  #skillTotals() {
    const origin = ORIGINS[this.draft.origin]?.skills ?? {};
    const profession = PROFESSIONS[this.draft.profession]?.skills ?? {};
    const totals = {};
    for (const key of Object.keys(BETYARSORS.skills)) {
      const value = (origin[key] ?? 0) + (profession[key] ?? 0);
      if (value) totals[key] = Math.min(BETYARSORS.skillMax, value);
    }
    return totals;
  }

  /* -------------------------------------------- */
  /*  Ellenőrzés                                  */
  /* -------------------------------------------- */

  #stepError(step = this.draft.step) {
    const s = this.draft;
    switch (STEPS[step]) {
      case "intro": return s.name?.trim() ? null : L("BETYARSORS.CharCreate.Error.Name");
      case "attributes": {
        const dice = Object.values(s.attributes);
        if (dice.some((d) => !d)) return L("BETYARSORS.CharCreate.Error.AttributesMissing");
        if (new Set(dice).size !== dice.length) return L("BETYARSORS.CharCreate.Error.AttributesUnique");
        return null;
      }
      case "origin": return s.origin ? null : L("BETYARSORS.CharCreate.Error.Origin");
      case "profession":
        if (!s.profession) return L("BETYARSORS.CharCreate.Error.Profession");
        return s.fortely ? null : L("BETYARSORS.CharCreate.Error.Fortely");
      case "combat": {
        const sum = Object.values(s.combat).reduce((a, b) => a + b, 0);
        return sum === COMBAT_POINTS ? null : game.i18n.format("BETYARSORS.CharCreate.Error.Combat", { points: COMBAT_POINTS, sum });
      }
      default: return null;
    }
  }

  /* -------------------------------------------- */
  /*  Megjelenítés                                */
  /* -------------------------------------------- */

  #gearView(list, prefix) {
    return (list ?? []).map((entry) => {
      if (typeof entry !== "object" || !entry.choose) {
        return typeof entry === "string" ? { item: this.#itemView(entry) } : { item: this.#itemView(entry.name, entry.qty, entry.as) };
      }
      const key = `${prefix}:${entry.choose}`;
      const selected = this.draft.choices[key] ?? 0;
      return {
        choice: {
          key,
          label: entry.label,
          options: entry.options.map((option, index) => ({
            index,
            label: option.label,
            selected: index === selected,
            multi: option.items.length > 1,
            items: option.items.map((item) => (typeof item === "string" ? this.#itemView(item) : this.#itemView(item.name, item.qty, item.as)))
          }))
        }
      };
    });
  }

  #itemView(name, qty = 1, label = name) {
    const doc = this.catalog?.get(name);
    const dice = doc?.system?.skillGearDice
      ? Object.entries(doc.system.skillGearDice).filter(([, n]) => n > 0)
        .map(([key, n]) => `+${n}d6 ${L(BETYARSORS.skills[key]?.label ?? BETYARSORS.combatSkills[key]?.label ?? key)}`)
      : doc?.type === "Fegyver" && doc.system.gearDice ? [`+${doc.system.gearDice}d6`] : [];
    return {
      name: label,
      qty: qty > 1 ? qty : null,
      img: doc?.img ?? "icons/svg/item-bag.svg",
      tooltip: esc(stripHTML(doc?.system?.description ?? doc?.system?.bonuses)), // Ló: a Bónuszok
      dice: dice.join(", "),
      missing: !doc
    };
  }

  #fortelyView(name) {
    const doc = this.fortelyok?.get(name);
    return { name, description: doc?.system?.description ?? "", missing: !doc };
  }

  #skillList(skills) {
    return Object.entries(skills ?? {}).map(([key, value]) => ({ label: L(BETYARSORS.skills[key]?.label ?? key), value }));
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    await this.#loadCatalogs();
    const s = this.draft;
    const stepKey = STEPS[s.step];
    const cfg = BETYARSORS;
    const origin = ORIGINS[s.origin];
    const profession = PROFESSIONS[s.profession];
    const used = Object.values(s.attributes).filter(Boolean);

    const ctx = {
      ...context,
      steps: STEPS.map((key, index) => ({
        index,
        num: index + 1,
        label: L(`BETYARSORS.CharCreate.Step.${key}`),
        current: index === s.step,
        done: index < s.step,
        reachable: index <= s.step || STEPS.slice(0, index).every((_, i) => !this.#stepError(i))
      })),
      [`is_${stepKey}`]: true,
      isFirst: s.step === 0,
      isLast: s.step === STEPS.length - 1,
      error: this.#stepError(),
      name: s.name,
      attributeDice: ATTRIBUTE_DICE.map((die) => ({ die, label: `d${die}`, rank: L(cfg.fateDice[die]) })),
      attributeRows: Object.entries(cfg.attributes).map(([key, def]) => ({
        key,
        label: L(def.label),
        options: ATTRIBUTE_DICE.map((die) => ({
          die,
          selected: s.attributes[key] === die,
          taken: s.attributes[key] !== die && used.includes(die)
        }))
      })),
      moraleNote: s.attributes.lelek
        ? game.i18n.format("BETYARSORS.CharCreate.MoraleNote", { die: s.attributes.lelek, morale: cfg.moraleByDie[s.attributes.lelek] ?? 0 })
        : "",
      origins: Object.entries(ORIGINS).map(([key, o]) => ({ key, name: o.name, selected: key === s.origin })),
      professions: Object.entries(PROFESSIONS).map(([key, p]) => ({ key, name: p.name, selected: key === s.profession })),
      origin: origin && {
        ...origin,
        skillList: this.#skillList(origin.skills),
        gearView: this.#gearView(origin.gear, "o"),
        fortelyView: this.#fortelyView(origin.fortely)
      },
      profession: profession && {
        ...profession,
        skillList: this.#skillList(profession.skills),
        gearView: this.#gearView(profession.gear, "p"),
        fortelyChoices: profession.fortelyok.map((name) => ({ ...this.#fortelyView(name), selected: name === s.fortely }))
      },
      combatPoints: COMBAT_POINTS,
      combatLeft: COMBAT_POINTS - Object.values(s.combat).reduce((a, b) => a + b, 0),
      combatRows: Object.entries(cfg.combatSkills).map(([key, def]) => ({
        key,
        label: L(def.label),
        attribute: L(cfg.attributes[def.attribute]?.label ?? ""),
        value: s.combat[key],
        pips: Array.from({ length: COMBAT_POINTS }, (_, i) => ({ filled: i < s.combat[key] }))
      })),
      horse: s.horse
    };

    if (stepKey === "summary") {
      const skills = this.#skillTotals();
      ctx.summary = {
        background: `${origin?.name ?? ""}, ${profession?.name ?? ""}`,
        attributes: Object.entries(cfg.attributes).map(([key, def]) => ({ label: L(def.label), die: `d${s.attributes[key]}` })),
        morale: cfg.moraleByDie[s.attributes.lelek] ?? 0,
        skills: Object.entries(skills).map(([key, value]) => ({ label: L(cfg.skills[key].label), value })),
        combat: Object.entries(s.combat).filter(([, v]) => v).map(([key, value]) => ({ label: L(cfg.combatSkills[key].label), value })),
        fortelyok: [origin?.fortely, s.fortely].filter(Boolean),
        gear: this.#allGear().map(({ name, qty, label }) => this.#itemView(name, qty, label)),
        money: origin?.money ?? 0
      };
      ctx.summary.missing = ctx.summary.gear.filter((g) => g.missing).map((g) => g.name);
    }
    return ctx;
  }

  _onRender(context, options) {
    super._onRender(context, options);
    // Mezők: név, Sorskocka-kiosztás, felszerelés-választás, kezdőló.
    this.element.querySelectorAll("[data-bind]").forEach((input) => {
      input.addEventListener("change", () => {
        const [kind, key] = input.dataset.bind.split("|");
        if (kind === "name") this.draft.name = input.value;
        else if (kind === "attr") this.#setAttribute(key, Number(input.value) || null);
        else if (kind === "choice") this.draft.choices[key] = Number(input.value) || 0;
        else if (kind === "horse") this.draft.horse = input.checked;
        this.render();
      });
    });
  }

  /** Egy Sorskocka csak egy tulajdonságé lehet: ha máshol már ki volt osztva, onnan levesszük. */
  #setAttribute(key, die) {
    if (die) for (const [k, d] of Object.entries(this.draft.attributes)) if (k !== key && d === die) this.draft.attributes[k] = null;
    this.draft.attributes[key] = die;
  }

  /* -------------------------------------------- */
  /*  Műveletek                                   */
  /* -------------------------------------------- */

  static #onNext() {
    const error = this.#stepError();
    if (error) return ui.notifications.warn(error);
    this.draft.step = Math.min(STEPS.length - 1, this.draft.step + 1);
    this.render();
  }

  static #onBack() {
    this.draft.step = Math.max(0, this.draft.step - 1);
    this.render();
  }

  static #onGoto(_event, target) {
    const index = Number(target.dataset.step);
    if (index > this.draft.step && STEPS.slice(0, index).some((_, i) => this.#stepError(i))) return;
    this.draft.step = index;
    this.render();
  }

  static #onPickOrigin(_event, target) {
    this.draft.origin = target.dataset.key;
    this.render();
  }

  static #onPickProfession(_event, target) {
    if (this.draft.profession !== target.dataset.key) {
      this.draft.profession = target.dataset.key;
      this.draft.fortely = null;
    }
    this.render();
  }

  static #onPickFortely(_event, target) {
    this.draft.fortely = target.dataset.name;
    this.render();
  }

  static #onCombatStep(_event, target) {
    const { key, delta } = target.dataset;
    const left = COMBAT_POINTS - Object.values(this.draft.combat).reduce((a, b) => a + b, 0);
    const next = this.draft.combat[key] + Number(delta);
    if (next < 0 || (Number(delta) > 0 && left <= 0)) return;
    this.draft.combat[key] = next;
    this.render();
  }

  static async #onFinish() {
    const error = STEPS.map((_, i) => this.#stepError(i)).find(Boolean);
    if (error) return ui.notifications.warn(error);
    await this.#apply();
    ui.notifications.info(game.i18n.format("BETYARSORS.CharCreate.Done", { name: this.draft.name }));
    this.close();
  }

  /** A karakterlap alaphelyzetbe állítása és feltöltése a választások szerint. */
  async #apply() {
    const s = this.draft;
    const cfg = BETYARSORS;
    const actor = this.actor;
    const origin = ORIGINS[s.origin];
    const profession = PROFESSIONS[s.profession];

    // 1) Minden korábbi tárgy és hatás törlése
    if (actor.items.size) await actor.deleteEmbeddedDocuments("Item", actor.items.map((i) => i.id));
    if (actor.effects.size) await actor.deleteEmbeddedDocuments("ActiveEffect", actor.effects.map((e) => e.id));

    // 2) Lapadatok alaphelyzetből (a játékos neve megmarad)
    const system = actor.system.schema.getInitialValue({});
    system.identity.player = actor.system.identity.player;
    system.identity.background = `${origin.name}, ${profession.name}`;
    for (const [key, die] of Object.entries(s.attributes)) system.attributes[key].die = die;
    for (const [key, value] of Object.entries(this.#skillTotals())) system.skills[key].value = value;
    for (const [key, value] of Object.entries(s.combat)) system.combatSkills[key].value = value;
    system.morale.value = cfg.moraleByDie[s.attributes.lelek] ?? 0;
    system.money.ft = origin.money;
    system.horses = actor.system.horses; // a hozzákapcsolt lovak (külön szereplők) megmaradnak
    await actor.update({ name: s.name.trim(), system }, { recursive: false, diff: false });

    // 3) Fortélyok és kezdőfelszerelés a compendiumokból
    const toItem = (doc, qty = 1, label = doc.name) => {
      const data = doc.toObject();
      data.name = label;
      delete data._id;
      delete data.folder;
      if (doc.type === "Targy") data.system.quantity = qty;
      data._stats = { ...(data._stats ?? {}), compendiumSource: doc.uuid };
      return data;
    };
    const items = [];
    const missing = [];
    for (const name of [origin.fortely, s.fortely]) {
      const doc = this.fortelyok.get(name);
      doc ? items.push(toItem(doc)) : missing.push(name);
    }
    const horses = [];
    for (const { name, qty, label } of this.#allGear()) {
      const doc = this.catalog.get(name);
      if (!doc) missing.push(label);
      else if (doc.documentName === "Actor") horses.push(doc);
      else items.push(toItem(doc, qty, label));
    }
    if (items.length) await actor.createEmbeddedDocuments("Item", items);
    for (const horse of horses) await linkHorse(actor, horse);
    if (missing.length) ui.notifications.warn(game.i18n.format("BETYARSORS.CharCreate.Missing", { items: missing.join(", ") }));
  }
}

/** Karakterlap gombja: figyelmeztetés (mindent töröl), majd a varázsló megnyitása. */
export async function openCharacterCreator(actor) {
  const confirmed = await DialogV2.confirm({
    window: { title: "BETYARSORS.CharCreate.Title", icon: "fa-solid fa-triangle-exclamation" },
    content: `<p>${L("BETYARSORS.CharCreate.Warning")}</p><p><strong>${L("BETYARSORS.CharCreate.WarningQuestion")}</strong></p>`,
    rejectClose: false,
    modal: true
  });
  if (confirmed) new BetyarsorsCharacterCreator(actor).render({ force: true });
}
