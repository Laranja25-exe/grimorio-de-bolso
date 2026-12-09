import { SUBCLASS_SPELLS_2014, SUBCLASS_SPELLS_2024 } from "./subclass-spells";
import { feats2014 } from "./2014/feats";
import { ITEMS_2014 } from "./2014/items";
import { ITEMS_2024 } from "./2024/items";
import { GEAR_2014, GEAR_2024 } from "./gear";
import { SPELLS_2014 } from "./2014/spells";
import { BEASTS_2014 } from "./2014/beasts";
import { BEASTS_2024 } from "./2024/beasts";
import { SPELLS_2024 } from "./2024/spells";
import { CASTING_2014 } from "./2014/casting";
import { CASTING_2024 } from "./2024/casting";
import { ContentPackSchema, type ContentPack, type Edition } from "@dnd/content-schema";
import { languages, proficiencies, skills } from "./catalogs";
import { backgrounds2014, classes2014 } from "./2014/classes";
import { races2014 } from "./2014/races";
import { backgrounds2024, classes2024, feats2024 } from "./2024/classes";
import { races2024 } from "./2024/races";
import { STARTING_EQUIPMENT } from "./starting-equipment";

export { SOURCES } from "./common";
export { OPTION_LIST_RULES } from "./option-lists";
export { SUBCLASS_CASTERS } from "./subclass-casters";
export { BOOK_OPTION_MECHANICS, BOOK_SUBCLASS_MECHANICS } from "./book-mechanics";

/** Atribuição exigida pela licença CC-BY-4.0, exibida na tela "Sobre" e na documentação. */
export const SRD_ATTRIBUTION = {
  "2014":
    "Este trabalho inclui material do System Reference Document 5.1 (“SRD 5.1”) da Wizards of the Coast LLC, disponível em https://dnd.wizards.com/resources/systems-reference-document. O SRD 5.1 está licenciado sob a Creative Commons Attribution 4.0 International License (https://creativecommons.org/licenses/by/4.0/legalcode).",
  "2024":
    "Este trabalho inclui material do System Reference Document 5.2.1 (“SRD 5.2.1”) da Wizards of the Coast LLC, disponível em https://www.dndbeyond.com/srd. O SRD 5.2.1 está licenciado sob a Creative Commons Attribution 4.0 International License (https://creativecommons.org/licenses/by/4.0/legalcode).",
} as const;

/** Junta o equipamento inicial (gerado à parte) às classes e antecedentes do SRD. */
const withKit = <T extends { id: string }>(list: T[], kits: Record<string, unknown>): T[] =>
  list.map((x) => (kits[x.id] ? { ...x, startingEquipment: kits[x.id] } : x));

const raw: Record<Edition, ContentPack> = {
  "2014": {
    edition: "2014",
    skills: skills("2014"),
    proficiencies: proficiencies("2014"),
    languages: languages("2014"),
    races: races2014,
    classes: withKit(classes2014, STARTING_EQUIPMENT["2014"].classes),
    backgrounds: withKit(backgrounds2014, STARTING_EQUIPMENT["2014"].backgrounds),
    feats: feats2014,
    items: [...ITEMS_2014, ...GEAR_2014],
    spells: SPELLS_2014,
    casting: CASTING_2014,
    subclassSpells: SUBCLASS_SPELLS_2014,
    beasts: BEASTS_2014,
  },
  "2024": {
    edition: "2024",
    skills: skills("2024"),
    proficiencies: proficiencies("2024"),
    languages: languages("2024"),
    races: races2024,
    classes: withKit(classes2024, STARTING_EQUIPMENT["2024"].classes),
    backgrounds: withKit(backgrounds2024, STARTING_EQUIPMENT["2024"].backgrounds),
    feats: feats2024,
    items: [...ITEMS_2024, ...GEAR_2024],
    spells: SPELLS_2024,
    casting: CASTING_2024,
    subclassSpells: SUBCLASS_SPELLS_2024,
    beasts: BEASTS_2024,
  },
};

/**
 * Pacotes do SRD validados pelo schema no carregamento. Um erro aqui é um bug de conteúdo e deve
 * falhar cedo e de forma visível (prompt mestre §32, regra 11: não esconder erros).
 */
export const SRD: Record<Edition, ContentPack> = {
  "2014": ContentPackSchema.parse(raw["2014"]),
  "2024": ContentPackSchema.parse(raw["2024"]),
};
