import { SYSTEM_PATH } from "../config.mjs";
import { BetyarsorsActorSheet } from "./base-sheets.mjs";
import { horseCardContext } from "../util/horse.mjs";
import { bindGearDicePicker, gearDiceEditorContext, setGearDice } from "../util/gear-dice-editor.mjs";

/**
 * Ló lap: ugyanaz a kártya, mint a lovas lapjának ló részlege (templates/actor/parts/horse-card.hbs),
 * itt szerkeszthető Felszereléskockával (mint a tárgyaknál), alatta Jegyzetek.
 */
export class BetyarsorsLoSheet extends BetyarsorsActorSheet {
  static DEFAULT_OPTIONS = {
    classes: ["Lo"],
    position: { width: 560, height: 600 },
    actions: {
      setGearDice: BetyarsorsLoSheet.#onSetGearDice
    }
  };

  static PARTS = {
    content: { template: `${SYSTEM_PATH}/templates/actor/lo-sheet.hbs`, scrollable: [""] }
  };

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    return {
      ...context,
      ...gearDiceEditorContext(this, this.document.system.skillGearDice),
      horse: { ...horseCardContext(this.document), disabled: !this.isEditable, gearEditor: true }
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    bindGearDicePicker(this.element);
  }

  /** A lónak nincs tárgylistája: ráhúzott tárgyat, hatást nem veszünk fel (láthatatlanok lennének). */
  async _onDropDocument(_event, _document) {
    return null;
  }

  static #onSetGearDice(_event, target) {
    return setGearDice(this, target);
  }
}
