import { describe, expect, it } from "vitest";
import { SRD } from "@dnd/content-srd";
import { collect, deriveSheet } from "@dnd/rules-engine";
import { choicePrompt, newDraft, optionLabel, pruneChoices, stepForIssue } from "./draft";

describe("rascunho do assistente", () => {
  it("começa vazio, com aumentos de antecedente só em 2024", () => {
    expect(newDraft("2014").backgroundAbilityBonuses).toBeNull();
    expect(newDraft("2024").backgroundAbilityBonuses).toEqual({});
    expect(newDraft("2014").abilityScores.base).toEqual({ str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 });
  });

  it("o motor aponta o que falta e cada pendência cai no passo certo", () => {
    const draft = newDraft("2014");
    const sheet = deriveSheet(draft, SRD["2014"]);
    const steps = sheet.issues
      .filter((i) => i.severity === "error")
      .map((i) => stepForIssue(i, collect(draft, SRD["2014"]).choices));
    expect(steps).toEqual(expect.arrayContaining(["race", "class", "background"]));
  });

  it("trocar a raça descarta as escolhas da raça anterior", () => {
    const draft = {
      ...newDraft("2014"),
      race: { raceId: "half-elf", subraceId: null, size: "medium" as const },
      choices: { "half-elf-skills": ["stealth", "insight"], "half-elf-language": ["dwarvish"] },
    };
    expect(pruneChoices(draft, SRD["2014"]).choices).toEqual(draft.choices);
    const changed = pruneChoices(
      { ...draft, race: { raceId: "human", subraceId: null, size: "medium" } },
      SRD["2014"],
    );
    expect(changed.choices).toEqual({});
  });

  it("escolhas de perícia de classe ficam no passo Classe; idiomas de 2024 no passo Antecedente", () => {
    const draft = {
      ...newDraft("2024"),
      classes: [{ classId: "fighter", level: 1, subclassId: null, hitPointRolls: [] }],
      choices: { "fighter-skills": ["athletics"], "creation-languages": ["elvish"] },
    };
    const sheet = deriveSheet(draft, SRD["2024"]);
    const choices = collect(draft, SRD["2024"]).choices;
    const issue = (path: string) => sheet.issues.find((i) => i.path === path)!;
    expect(stepForIssue(issue("choices.fighter-skills"), choices)).toBe("class");
    expect(stepForIssue(issue("choices.creation-languages"), choices)).toBe("background");
  });

  it("rótulos e instruções em pt-BR, na terminologia da edição", () => {
    const fighter = SRD["2014"].classes.find((c) => c.id === "fighter")!;
    const skills = fighter.choices[0]!;
    expect(choicePrompt(skills)).toBe("Escolha 2 perícias");
    expect(optionLabel(skills, "animal-handling", SRD["2014"])).toBe("Adestrar Animais");
    const druid24 = SRD["2024"].classes.find((c) => c.id === "druid")!;
    expect(optionLabel(druid24.choices[0]!, "animal-handling", SRD["2024"])).toBe("Lidar com Animais");
  });
});
