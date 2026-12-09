import type { ContentPack, Edition } from "@dnd/content-schema";
import { SRD } from "@dnd/content-srd";
import {
  CharacterStateSchema,
  collect,
  deriveSheet,
  type CharacterState,
  type DerivedSheet,
  type ValidationIssue,
} from "@dnd/rules-engine";
import { StorageError, type CharacterRecord, type CharacterSummaryInfo, type Storage } from "../data/storage";
import { buildExport, exportFileName, parseExport } from "./transfer";

/** O personagem viola regras da edição (modo estrito — ADR-001, D-04). Nada foi gravado. */
export class RuleViolationError extends Error {
  constructor(readonly issues: ValidationIssue[]) {
    super(issues.map((i) => i.message).join("\n"));
    this.name = "RuleViolationError";
  }
}

export interface LoadedCharacter {
  record: CharacterRecord;
  state: CharacterState;
  sheet: DerivedSheet;
}

const summaryOf = (state: CharacterState): CharacterSummaryInfo => ({
  raceId: state.race.raceId,
  subraceId: state.race.subraceId,
  classes: state.classes.map((c) => ({ ...c })),
  level: state.classes.reduce((acc, c) => acc + c.level, 0),
  portrait: state.portrait,
  portraitFrame: state.portraitFrame,
});

/**
 * Caso de uso "salvar personagem" (arquitetura §4.4): valida o formato, valida as regras com o motor,
 * descarta respostas órfãs e só então grava, registrando o evento no histórico.
 */
const issueKey = (i: { code: string; path: string }) => `${i.code}|${i.path}`;

export class CharacterService {
  constructor(
    private readonly storage: Storage,
    private packs: Record<Edition, ContentPack> = SRD,
  ) {}

  /** Conteúdo em uso: SRD + o que veio dos livros do jogador (M33). */
  setPacks(packs: Record<Edition, ContentPack>) {
    this.packs = packs;
  }

  /** Valida e devolve o estado normalizado (sem respostas órfãs) e a ficha calculada. */
  /**
   * `tolerated`: pendências que a ficha já tinha antes da alteração (por exemplo, uma escolha nova
   * que veio com conteúdo do livro). Elas aparecem na ficha, mas não impedem de gravar PV, dano,
   * rolagens e outras mudanças que não têm nada a ver com elas. Só um erro NOVO bloqueia.
   */
  check(
    input: unknown,
    tolerated: ReadonlySet<string> = new Set(),
  ): { state: CharacterState; sheet: DerivedSheet } {
    const parsed = CharacterStateSchema.parse(input);
    const pack = this.packs[parsed.edition];
    const activeChoices = new Set(collect(parsed, pack).choices.map((c) => c.choice.id));
    const state: CharacterState = {
      ...parsed,
      choices: Object.fromEntries(Object.entries(parsed.choices).filter(([id]) => activeChoices.has(id))),
    };
    const sheet = deriveSheet(state, pack);
    const errors = sheet.issues.filter((i) => i.severity === "error" && !tolerated.has(issueKey(i)));
    if (errors.length > 0) throw new RuleViolationError(errors);
    return { state, sheet };
  }

  /** Pendências que a ficha gravada já tem (não bloqueiam a próxima gravação). */
  private async existingErrors(profileId: string, id: string): Promise<Set<string>> {
    try {
      const stored = CharacterStateSchema.parse((await this.storage.getCharacter(profileId, id)).state);
      const sheet = deriveSheet(stored, this.packs[stored.edition]);
      return new Set(sheet.issues.filter((i) => i.severity === "error").map(issueKey));
    } catch {
      return new Set();
    }
  }

  async create(profileId: string, input: unknown): Promise<LoadedCharacter> {
    const { state, sheet } = this.check(input);
    const record = await this.storage.saveCharacter(
      profileId,
      { state, summary: summaryOf(state), eventType: "created", eventPayload: {} },
      null,
    );
    return { record, state, sheet };
  }

  async update(
    profileId: string,
    input: unknown,
    expectedRevision: number,
    eventType = "edited",
    eventPayload: Record<string, unknown> = {},
  ): Promise<LoadedCharacter> {
    const id = (input as { id?: unknown } | null)?.id;
    const tolerated = typeof id === "string" ? await this.existingErrors(profileId, id) : new Set<string>();
    const { state, sheet } = this.check(input, tolerated);
    const record = await this.storage.saveCharacter(
      profileId,
      { state, summary: summaryOf(state), eventType, eventPayload },
      expectedRevision,
    );
    return { record, state, sheet };
  }

  /** Cria uma cópia independente (novo ID, nome com "(cópia)"), registrando a origem no histórico. */
  async duplicate(profileId: string, id: string, copySuffix: string): Promise<LoadedCharacter> {
    const { state } = await this.load(profileId, id);
    const name = `${state.name} ${copySuffix}`.slice(0, 120);
    const copy: CharacterState = { ...state, id: crypto.randomUUID(), name };
    const { sheet } = this.check(copy);
    const record = await this.storage.saveCharacter(
      profileId,
      { state: copy, summary: summaryOf(copy), eventType: "duplicated", eventPayload: { from: id } },
      null,
    );
    return { record, state: copy, sheet };
  }

  /** Monta o arquivo de exportação (JSON com verificação de integridade e retrato embutido). */
  async exportCharacter(
    profileId: string,
    id: string,
    appVersion: string,
  ): Promise<{ fileName: string; contents: string }> {
    const { state } = await this.load(profileId, id);
    const portrait = state.portrait ? await this.storage.readPortrait(profileId, state.portrait) : null;
    return { fileName: exportFileName(state), contents: await buildExport(state, portrait, appVersion) };
  }

  /**
   * Importa uma ficha exportada: confere integridade e formato (`parseExport`), depois as regras no motor
   * (modo estrito). Se o perfil já tiver um personagem com o mesmo ID, importa como cópia — nunca por cima.
   */
  async importCharacter(profileId: string, text: string, copySuffix: string): Promise<LoadedCharacter> {
    const { character, portrait } = await parseExport(text);
    let state: CharacterState = character;
    const exists = await this.storage.getCharacter(profileId, state.id).then(
      () => true,
      (e: unknown) => {
        if (e instanceof StorageError && e.code === "not-found") return false;
        throw e;
      },
    );
    if (exists)
      state = { ...state, id: crypto.randomUUID(), name: `${state.name} ${copySuffix}`.slice(0, 120) };
    const checked = this.check({ ...state, portrait: null });
    const portraitName = portrait ? await this.storage.savePortraitData(profileId, portrait) : null;
    const final: CharacterState = { ...checked.state, portrait: portraitName };
    const record = await this.storage.saveCharacter(
      profileId,
      {
        state: final,
        summary: summaryOf(final),
        eventType: "imported",
        eventPayload: { originalId: character.id },
      },
      null,
    );
    return { record, state: final, sheet: checked.sheet };
  }

  async load(profileId: string, id: string): Promise<LoadedCharacter> {
    const record = await this.storage.getCharacter(profileId, id);
    const state = CharacterStateSchema.parse(record.state);
    return { record, state, sheet: deriveSheet(state, this.packs[state.edition]) };
  }
}
