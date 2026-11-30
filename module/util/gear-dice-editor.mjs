import { BETYARSORS } from "../config.mjs";

/**
 * Jártasságonkénti Felszereléskocka szerkesztő (system.skillGearDice) – a Tárgy/Ruha lap és a Ló lap közös része.
 * Sablon: templates/actor/parts/gear-dice.hbs ("betyarsors.gear-dice"); akció: data-action="setGearDice".
 */

/** Sablonadatok: hozzáadható jártasságok, a beállított jártasságok sorai. */
export function gearDiceEditorContext(app, diceBySkill) {
  if (!diceBySkill) return { hasSkillGearDice: false, availableGearSkills: [], addGearDiceOptions: [], gearSkillRows: [] };
  const options = (selected) =>
    Array.from({ length: BETYARSORS.gearDiceMax }, (_, i) => ({ value: i + 1, label: `${i + 1}d6`, selected: i + 1 === selected }));
  const skills = Object.entries({ ...BETYARSORS.skills, ...BETYARSORS.combatSkills })
    .map(([value, def]) => ({ value, label: game.i18n.localize(def.label) }))
    .sort((a, b) => a.label.localeCompare(b.label, "hu"));
  return {
    hasSkillGearDice: true,
    gearAddId: `${app.id}-gear-add`,
    availableGearSkills: skills.filter(({ value }) => !diceBySkill[value]),
    addGearDiceOptions: options(),
    gearSkillRows: skills.filter(({ value }) => diceBySkill[value] > 0).map(({ value, label }) => ({
      key: value,
      label,
      dice: diceBySkill[value],
      pickerId: `${app.id}-gear-${value}`,
      options: options(diceBySkill[value])
    }))
  };
}

/** _onRender: az új kocka felugrójában a jártasság kiválasztása nyitja meg a kockaszám gombokat. */
export function bindGearDicePicker(element) {
  const select = element.querySelector("[data-gear-skill-picker]");
  if (!select) return;
  const picker = select.closest(".item-gear-picker");
  const choices = picker.querySelector("fieldset");
  picker.onbeforetoggle = (event) => {
    if (event.newState === "open") {
      select.value = "";
      choices.disabled = true;
    }
  };
  select.onchange = (event) => {
    // A jártasság kiválasztása még ne küldje be a lap űrlapját.
    event.stopPropagation();
    choices.disabled = !select.value;
  };
}

/** setGearDice akció: a felugróban választott kockaszám mentése (0 = eltávolítás). */
export async function setGearDice(app, target) {
  const diceBySkill = app.document.system.skillGearDice;
  if (!app.isEditable || !diceBySkill) return;
  const picker = target.closest(".item-gear-picker");
  if (!picker?.matches(":popover-open") || picker.inert) return;
  const editing = !!picker.dataset.skill;
  const skill = picker.dataset.skill || picker.querySelector("select")?.value;
  const dice = Number(target.dataset.dice);
  if (!Object.hasOwn(diceBySkill, skill) || editing !== (diceBySkill[skill] > 0)) return;
  if (!Number.isInteger(dice) || dice < (editing ? 0 : 1) || dice > BETYARSORS.gearDiceMax) return;
  picker.inert = true;
  try {
    if (dice !== diceBySkill[skill]) await app.document.update({ [`system.skillGearDice.${skill}`]: dice });
    if (picker.matches(":popover-open")) picker.hidePopover();
  } finally {
    picker.inert = false;
  }
}
