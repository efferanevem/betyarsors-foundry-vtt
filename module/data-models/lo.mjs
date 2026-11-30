import { BETYARSORS } from "../config.mjs";
import { BaseActorDataModel } from "./base-actor.mjs";
import { skillGearDiceField } from "./base-item.mjs";
import { int } from "./creature.mjs";

const { StringField } = foundry.data.fields;

const text = () => new StringField({ required: false, blank: true, initial: "" });

/**
 * Ló – önálló szereplő. A neve a szereplő neve; a Karakter/NJK lapjára ráhúzva hozzá kapcsolódik
 * (system.horses = a lovak UUID-jai), és a lovas lapján ugyanez a kártya jelenik meg.
 * Felszereléskocka: mint a tárgyaknál, jártasságonként; a lovas dobásainál felajánlja (util/gear-items.mjs).
 */
export class LoDataModel extends BaseActorDataModel {
  static defineSchema() {
    return {
      ...super.defineSchema(),
      breed: text(), // Fajtája
      bonuses: text(), // Bónuszok (szabad szöveg)
      health: int({ min: 0, max: BETYARSORS.horseHealth.length - 1 }),
      exhaustion: int({ min: 0, max: BETYARSORS.horseExhaustion.length - 1 }),
      skillGearDice: skillGearDiceField()
    };
  }
}
