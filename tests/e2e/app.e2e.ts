/**
 * Teste ponta a ponta no APP REAL (Tauri + Rust + SQLite), via WebDriver (tauri-driver).
 * Fecha a pendência B-06: valida a ligação interface ↔ comandos Rust ↔ banco.
 *
 * Uso: pnpm e2e   (requer o binário release: pnpm --filter @dnd/desktop tauri build --no-bundle)
 * Linux: requer WebKitWebDriver (pacote webkit2gtk-driver) e tauri-driver (cargo install tauri-driver).
 * Windows (CI): requer msedgedriver compatível com o WebView2.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Builder, By, Key, until, type WebDriver } from "selenium-webdriver";
import { sampleBookPdf } from "../../apps/desktop/src/test/sample-book";

const root = join(import.meta.dirname, "..", "..");
const binary = join(
  root,
  "apps/desktop/src-tauri/target/release",
  process.platform === "win32" ? "dnd-companion.exe" : "dnd-companion",
);
const shotsDir = process.env.E2E_SHOTS ?? join(tmpdir(), "dnd-e2e-shots");
const dataHome = mkdtempSync(join(tmpdir(), "dnd-e2e-data-")); // dados isolados do usuário real

const results: Array<[string, boolean, string?]> = [];
async function step(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    results.push([name, true]);
    console.log(`  ✓ ${name}`);
  } catch (e) {
    results.push([name, false, String(e)]);
    console.log(`  ✗ ${name}\n    ${String(e).split("\n")[0]}`);
    throw e;
  }
}

function startDriver(): ChildProcess {
  // E2E_NATIVE_DRIVER: caminho do msedgedriver (Windows) com a versão do WebView2 instalado.
  const args = process.env.E2E_NATIVE_DRIVER ? ["--native-driver", process.env.E2E_NATIVE_DRIVER] : [];
  return spawn("tauri-driver", args, {
    env: {
      ...process.env,
      XDG_DATA_HOME: dataHome,
      DNDC_DATA_DIR: join(dataHome, "dnd-companion"),
      DNDC_OCR_FAKE: "1",
    },
    // E2E_VERBOSE=1 mostra o que o driver diz (útil no CI).
    stdio: process.env.E2E_VERBOSE ? "inherit" : "ignore",
  });
}

async function session(): Promise<WebDriver> {
  const caps = { browserName: "wry", "tauri:options": { application: binary } };
  let last: unknown = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    try {
      return await new Builder().usingServer("http://127.0.0.1:4444/").withCapabilities(caps).build();
    } catch (e) {
      last = e;
      if (process.env.E2E_VERBOSE) console.error(`sessão, tentativa ${attempt + 1}: ${String(e)}`);
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  throw new Error(`tauri-driver não respondeu: ${String(last)}`);
}

const xpathText = (tag: string, text: string) =>
  By.xpath(`//${tag}[normalize-space(.)=${JSON.stringify(text)}]`);
const byLabel = (label: string) => By.css(`[aria-label=${JSON.stringify(label)}]`);
// Botões cujo nome acessível vem do conteúdo (M29), sem aria-label.
const profileButton = (name: string) =>
  By.xpath(
    `//button[contains(@class,"profile-open")][.//span[contains(@class,"profile-name")][normalize-space(.)=${JSON.stringify(name)}]]`,
  );
const explainButton = (label: string) =>
  By.xpath(
    `//button[contains(@class,"explain-trigger")][starts-with(normalize-space(.),${JSON.stringify(label + ":")})]`,
  );

async function find(d: WebDriver, by: By, timeout = 10_000) {
  const el = await d.wait(until.elementLocated(by), timeout);
  await d.wait(until.elementIsVisible(el), timeout);
  return el;
}
async function shot(d: WebDriver, name: string) {
  writeFileSync(join(shotsDir, `${name}.png`), await d.takeScreenshot(), "base64");
}

async function main() {
  mkdirSync(shotsDir, { recursive: true });
  let driver = startDriver();
  let d = await session();

  try {
    console.log("Sessão 1 — app recém-instalado");
    await step("primeiro uso mostra o estado vazio de perfis", async () => {
      await find(d, xpathText("h2", "Crie o seu primeiro perfil"));
      await shot(d, "01-primeiro-uso");
    });

    await step("cria um perfil pela interface (Rust grava no SQLite)", async () => {
      await (await find(d, xpathText("button", "Criar perfil"))).click();
      const input = await find(d, By.css("[role=dialog] input"));
      await input.sendKeys("Rafa");
      await (await find(d, By.css("[role=dialog] button[type=submit]"))).click();
      await find(d, xpathText("h2", "Nenhum personagem ainda"));
    });

    await step("cria o cenário 1 pelo assistente de criação", async () => {
      const click = async (by: By) => (await find(d, by)).click();
      const choose = async (label: string, value: string) => {
        const select = await find(
          d,
          By.xpath(`//label[normalize-space(.)=${JSON.stringify(label)}]/following-sibling::select`),
        );
        await select.findElement(By.css(`option[value=${JSON.stringify(value)}]`)).click();
      };
      const option = (group: string, label: string) =>
        By.xpath(
          `//fieldset[legend[normalize-space(.)=${JSON.stringify(group)}]]//label[starts-with(normalize-space(.), ${JSON.stringify(label)})]`,
        );
      const next = () => click(xpathText("button", "Próximo"));

      await click(xpathText("button", "Novo personagem"));
      await click(By.xpath("//label[contains(., 'D&D 2014')]"));
      await shot(d, "06-criacao-edicao");
      await next();
      await choose("Raça", "human");
      await click(option("Humano", "Élfico"));
      await next();
      await choose("Antecedente", "acolyte");
      await click(option("Acólito", "Anão"));
      await click(option("Acólito", "Celestial"));
      await next();
      await choose("Classe", "fighter");
      await click(option("Guerreiro", "Atletismo"));
      await click(option("Guerreiro", "Percepção"));
      await click(option("Estilo de Luta", "Defesa"));
      await shot(d, "07-criacao-classe");
      await next();
      for (const [ability, times] of [
        ["Força", 7],
        ["Destreza", 5],
        ["Constituição", 6],
        ["Sabedoria", 4],
        ["Carisma", 2],
      ] as const) {
        for (let i = 0; i < times; i++) await click(byLabel(`Aumentar ${ability}`));
      }
      await find(d, xpathText("p", "Pontos restantes: 0 de 27"));
      await shot(d, "08-criacao-atributos");
      await next();
      // Passo Magias: o Guerreiro não conjura.
      await find(d, xpathText("p", "Neste nível, o personagem ainda não conjura magias."));
      await next();
      await (
        await find(d, By.xpath("//label[normalize-space(.)='Nome do personagem']/following-sibling::input"))
      ).sendKeys("Aldric");
      await next();
      await find(d, xpathText("p", "Tudo certo. O personagem pode ser criado."));
      await shot(d, "09-criacao-revisao");
      await click(xpathText("button", "Criar personagem"));
      await find(d, xpathText("p", "Aldric foi criado."));
    });

    await step("biblioteca lista o personagem criado (TauriStorage ↔ Rust)", async () => {
      await find(d, xpathText("span", "Aldric"));
      await find(d, xpathText("p", "Humano, Guerreiro 1"));
      await shot(d, "02-biblioteca-cards");
    });

    await step("ficha: valores do motor, explicação da CA e PV salvos no banco", async () => {
      await (await find(d, By.css(".card button.link-button"))).click();
      await find(d, xpathText("h1", "Aldric"));
      await (await find(d, explainButton("Classe de Armadura"))).click();
      const pop = await find(d, By.css(".explain"));
      const text = await pop.getText();
      if (!/Base sem armadura\s*10/.test(text) || !/Destreza\s*\+2/.test(text))
        throw new Error(`explicação:\n${text}`);
      await shot(d, "03-ficha-principal");
      await d.actions().sendKeys("\uE00C").perform(); // Esc
      const hp = await find(
        d,
        By.xpath("//label[normalize-space(.)='PV atuais']/following-sibling::span/input"),
      );
      await hp.clear();
      await hp.sendKeys("7");
      await (await find(d, xpathText("button", "Salvar PV"))).click();
      await find(d, xpathText("p", "Pontos de vida salvos."));
      await (await find(d, xpathText("button", "Voltar à biblioteca"))).click();
    });

    await step("subir de nível: prévia, confirmação e nível gravado no banco", async () => {
      await (await find(d, By.css(".card button.link-button"))).click();
      await find(d, xpathText("h1", "Aldric"));
      // Rolagem pela ficha (dado do app) gravada no histórico do banco
      await (await find(d, byLabel("Rolar Atletismo"))).click();
      await find(d, By.css(".dice-last .roll-total"));
      await shot(d, "03b-rolagem");
      await (await find(d, xpathText("button", "Subir de nível"))).click();
      await find(d, xpathText("h1", "Aldric: nível 1 → 2"));
      await find(d, xpathText("strong", "Surto de Ação (um uso)"));
      await shot(d, "04-subir-de-nivel");
      await (await find(d, xpathText("button", "Confirmar: subir para o nível 2"))).click();
      await find(d, xpathText("p", "Aldric subiu para o nível 2."));
      await (
        await find(d, By.xpath("//button[@role='tab' and normalize-space(.)='Características']"))
      ).click();
      await find(d, xpathText("strong", "Surto de Ação (um uso)"));
      await shot(d, "04b-caracteristicas");
      // Recursos (M14): gasta o Surto de Ação e recupera no descanso curto, com prévia
      await (await find(d, By.xpath("//button[@role='tab' and normalize-space(.)='Principal']"))).click();
      await (await find(d, byLabel("Usar Surto de Ação"))).click();
      await find(d, xpathText("p", "Surto de Ação: uso registrado."));
      await (await find(d, xpathText("button", "Descanso curto"))).click();
      await find(d, xpathText("th", "Surto de Ação"));
      await shot(d, "04c-descanso-curto");
      await (await find(d, xpathText("button", "Concluir descanso curto"))).click();
      await find(d, xpathText("p", "Descanso curto concluído."));
      await shot(d, "04d-recursos");
      // Condições (M15): Envenenado com o resumo na ficha; a rolagem mostra o motivo
      const pick = await find(
        d,
        By.xpath("//label[normalize-space(.)='Condição']/following-sibling::select[1]"),
      );
      await pick.sendKeys("Envenenado");
      await (await find(d, xpathText("button", "Adicionar condição"))).click();
      await find(d, xpathText("p", "Envenenado: condição adicionada."));
      await (await find(d, byLabel("Rolar Atletismo"))).click();
      await find(d, xpathText("p", "Desvantagem: Envenenado"));
      await shot(d, "04e-envenenado");
      // Dano e morte (M16): cai a 0 PV e faz um teste contra a morte
      const amount = await find(
        d,
        By.xpath("//label[normalize-space(.)='Quantidade']/following-sibling::input[1]"),
      );
      await amount.sendKeys("10"); // 7 PV → 0, sobram 3 (< 20): cai sem morrer
      await (await find(d, xpathText("button", "Sofrer dano"))).click();
      await find(d, By.xpath("//p[starts-with(normalize-space(.), 'Sofreu 10 de dano.')]"));
      await (await find(d, xpathText("button", "Rolar teste contra a morte"))).click();
      await find(
        d,
        By.xpath(
          "//p[starts-with(normalize-space(.), 'Teste contra a morte:') or starts-with(normalize-space(.), '1 natural') or starts-with(normalize-space(.), '20 natural')]",
        ),
      );
      await shot(d, "04f-testes-contra-a-morte");
      // Modo de jogo (M17): a mesma ficha compacta; combate pela iniciativa e ataque desarmado
      await (await find(d, xpathText("button", "Modo de jogo"))).click();
      await (await find(d, xpathText("button", "Rolar iniciativa e começar"))).click();
      await find(d, By.xpath("//p[starts-with(normalize-space(.), 'Combate começou: iniciativa')]"));
      // com 0 PV ele está Inconsciente: o ataque fica bloqueado, com o motivo
      await find(d, xpathText("p", "Inconsciente: sem ações, ações bônus nem reações."));
      await shot(d, "04g-modo-de-jogo");
      await (await find(d, xpathText("button", "Ficha completa"))).click();
      // Inventário (M18): Cota de Malha do catálogo, equipada, muda a CA
      await (await find(d, By.xpath("//button[@role='tab' and normalize-space(.)='Inventário']"))).click();
      await (await find(d, xpathText("summary", "Adicionar do catálogo"))).click();
      await (
        await find(d, By.xpath("//label[normalize-space(.)='Buscar item']/following-sibling::input[1]"))
      ).sendKeys("Cota de Malha");
      await (await find(d, byLabel("Adicionar Cota de Malha"))).click();
      await (await find(d, byLabel("Equipar Cota de Malha"))).click();
      await find(d, xpathText("p", "Cota de Malha: equipado."));
      await shot(d, "04h-inventario");
      await (await find(d, By.xpath("//button[@role='tab' and normalize-space(.)='Principal']"))).click();
      await find(
        d,
        By.xpath("//dt[normalize-space(.)='CA']/following-sibling::dd[contains(normalize-space(.), '17')]"),
      );
      await (await find(d, xpathText("button", "Voltar à biblioteca"))).click();
    });

    await step("duplicar cria a cópia no banco", async () => {
      await (await find(d, byLabel("Ações de Aldric"))).click();
      await (await find(d, xpathText("div", "Duplicar"))).click();
      await find(d, xpathText("p", "Cópia criada: Aldric (cópia)"));
    });

    await step("lista e grade; a escolha da visualização é salva", async () => {
      await (await find(d, xpathText("button", "Lista"))).click();
      await find(d, By.css("table"));
      await shot(d, "04-biblioteca-lista");
    });

    await step("arquivar e excluir a cópia (com confirmação)", async () => {
      await (await find(d, byLabel("Ações de Aldric (cópia)"))).click();
      await (await find(d, xpathText("div", "Arquivar"))).click();
      await find(d, xpathText("p", "Aldric (cópia) foi arquivado."));
      await (await find(d, xpathText("label", "Mostrar arquivados"))).click();
      await (await find(d, byLabel("Ações de Aldric (cópia)"))).click();
      await (await find(d, xpathText("div", "Excluir definitivamente"))).click();
      await (await find(d, By.css("[role=alertdialog] .btn-danger"))).click();
      await find(d, xpathText("p", "Aldric (cópia) foi excluído."));
    });

    await step(
      "backup e restauração pelos comandos Rust (os diálogos nativos são a única parte manual)",
      async () => {
        const dest = join(dataHome, "pendrive");
        mkdirSync(dest, { recursive: true });
        const invoke = (cmd: string, args: object) =>
          d.executeAsyncScript(
            "const [cmd, args, done] = arguments;" +
              "window.__TAURI_INTERNALS__.invoke(cmd, args).then((r) => done({ ok: r }), (e) => done({ err: e }));",
            cmd,
            args,
          ) as Promise<{ ok?: any; err?: any }>;
        const profiles = (await invoke("profiles_list", { includeArchived: false })).ok as Array<{
          id: string;
        }>;
        const backup = await invoke("profile_backup", { profileId: profiles[0]!.id, destDir: dest });
        if (!backup.ok || backup.ok.characterCount !== 1)
          throw new Error(`backup: ${JSON.stringify(backup)}`);
        const restored = await invoke("profile_restore", { backupDir: backup.ok.folder });
        if (restored.ok?.name !== "Rafa (restaurado)")
          throw new Error(`restauração: ${JSON.stringify(restored)}`);
        const chars = await invoke("characters_list", { profileId: restored.ok.id, includeArchived: false });
        if (chars.ok?.[0]?.name !== "Aldric")
          throw new Error(`personagens restaurados: ${JSON.stringify(chars)}`);
        const path = join(dest, "ficha.json");
        const w = await invoke("export_write", { path, contents: '{"ok":1}' });
        const r = await invoke("import_read", { path });
        if (w.err || r.ok !== '{"ok":1}')
          throw new Error(`exportar/importar arquivo: ${JSON.stringify({ w, r })}`);
      },
    );
  } finally {
    await d.quit().catch(() => undefined);
    driver.kill();
  }

  console.log("Sessão 2 — app reaberto (os dados precisam continuar lá)");
  driver = startDriver();
  d = await session();
  try {
    await step("perfil, personagem, PV e visualização persistem após reabrir", async () => {
      await find(d, profileButton("Rafa (restaurado)")); // perfil restaurado também persiste
      await (await find(d, profileButton("Rafa"))).click();
      await find(d, By.css("table")); // preferência "lista" lembrada
      const rows = await d.findElements(By.css("tbody tr"));
      if (rows.length !== 1) throw new Error(`esperado 1 personagem, encontrado ${rows.length}`);
      await shot(d, "05-reaberto");
      await (await find(d, By.css("tbody button.link-button"))).click();
      const hp = await find(
        d,
        By.xpath("//label[normalize-space(.)='PV atuais']/following-sibling::span/input"),
      );
      const value = await hp.getAttribute("value");
      // 0 PV desde o passo de dano (M16); os testes contra a morte também persistem
      if (value !== "0") throw new Error(`PV atuais após reabrir: ${value} (esperado 0)`);
      await find(d, By.css("[aria-label='Testes contra a morte'], .health-dead"));
    });

    await step(
      "magias (M19): Mago criado, grimório, preparar e conjurar gasta o espaço no banco",
      async () => {
        const click = async (by: By) => (await find(d, by)).click();
        const choose = async (label: string, value: string) => {
          const select = await find(
            d,
            By.xpath(`//label[normalize-space(.)=${JSON.stringify(label)}]/following-sibling::select`),
          );
          await select.findElement(By.css(`option[value=${JSON.stringify(value)}]`)).click();
        };
        const option = (group: string, label: string) =>
          By.xpath(
            `//fieldset[legend[normalize-space(.)=${JSON.stringify(group)}]]//label[starts-with(normalize-space(.), ${JSON.stringify(label)})]`,
          );
        const next = () => click(xpathText("button", "Próximo"));
        await click(xpathText("button", "Voltar à biblioteca"));
        await click(xpathText("button", "Novo personagem"));
        await click(By.xpath("//label[contains(., 'D&D 2014')]"));
        await next();
        await choose("Raça", "human");
        await click(option("Humano", "Élfico"));
        await next();
        await choose("Antecedente", "acolyte");
        await click(option("Acólito", "Anão"));
        await click(option("Acólito", "Celestial"));
        await next();
        await choose("Classe", "wizard");
        await click(option("Mago", "Arcanismo"));
        await click(option("Mago", "História"));
        await next();
        for (const [ability, times] of [
          ["Inteligência", 7],
          ["Destreza", 5],
          ["Constituição", 6],
          ["Sabedoria", 4],
          ["Carisma", 2],
        ] as const) {
          for (let i = 0; i < times; i++) await click(byLabel(`Aumentar ${ability}`));
        }
        await find(d, xpathText("p", "Pontos restantes: 0 de 27"));
        await next();
        await next(); // Magias (o Guerreiro não conjura)
        await (
          await find(d, By.xpath("//label[normalize-space(.)='Nome do personagem']/following-sibling::input"))
        ).sendKeys("Merlin");
        await next();
        await click(xpathText("button", "Criar personagem"));
        await find(d, xpathText("p", "Merlin foi criado."));
        await click(
          By.xpath("//button[contains(@class,'link-button') and contains(normalize-space(.), 'Merlin')]"),
        );
        await find(d, xpathText("h1", "Merlin"));
        await click(By.xpath("//button[@role='tab' and normalize-space(.)='Magias']"));
        await (await find(d, By.css("input[type=search]"))).sendKeys("Mísseis Mágicos");
        await click(byLabel("Copiar Mísseis Mágicos para o grimório"));
        await find(d, xpathText("p", "Mísseis Mágicos: no grimório (prepare para conjurar)."));
        await click(byLabel("Preparar Mísseis Mágicos"));
        await find(d, xpathText("p", "Mísseis Mágicos: preparada."));
        await click(byLabel("Conjurar Mísseis Mágicos"));
        await click(By.xpath("//div[@role='group']//button[normalize-space(.)='Conjurar']"));
        await find(d, xpathText("p", "Mísseis Mágicos conjurada com espaço de 1º círculo."));
        await find(
          d,
          By.xpath("//li[contains(@class,'slot-row') and contains(normalize-space(.), '1 de 2')]"),
        );
        await shot(d, "04i-magias");
      },
    );

    await step(
      "multiclasse (M20): Mago 1 entra em Clérigo e os espaços seguem a tabela de multiclasse",
      async () => {
        const click = async (by: By) => (await find(d, by)).click();
        await click(xpathText("button", "Subir de nível"));
        await find(d, xpathText("h1", "Merlin: nível 1 → 2"));
        const select = await find(
          d,
          By.xpath("//label[normalize-space(.)='Nova classe']/following-sibling::select"),
        );
        await select.findElement(By.css("option[value='cleric']")).click();
        // O Clérigo já pode vir selecionado na lista (primeira classe permitida): marca a opção.
        await click(By.xpath("//label[normalize-space(.)='Nova classe (multiclasse)']"));
        await find(d, By.xpath("//h2[normalize-space(.)='O que você ganha: Clérigo nível 1 (nova classe)']"));
        await click(By.xpath("//label[normalize-space(.)='Domínio da Vida']"));
        await click(xpathText("button", "Confirmar: subir para o nível 2"));
        await find(d, xpathText("p", "Merlin subiu para o nível 2."));
        await find(d, By.xpath("//p[contains(., 'Mago 1 / Clérigo 1 (Domínio da Vida)')]"));
        await click(By.xpath("//button[@role='tab' and normalize-space(.)='Magias']"));
        await find(
          d,
          By.xpath("//p[normalize-space(.)='Pela tabela de Multiclasse: nível de conjurador 2']"),
        );
        await find(
          d,
          By.xpath("//li[contains(@class,'slot-row') and contains(normalize-space(.), '2 de 3')]"),
        );
        await shot(d, "04j-multiclasse");
      },
    );

    await step("homebrew (M21): sobrescrever PV máximos grava, avisa e volta ao cálculo", async () => {
      const click = async (by: By) => (await find(d, by)).click();
      await click(By.xpath("//button[@role='tab' and normalize-space(.)='Características']"));
      const input = await find(
        d,
        By.xpath("//input[@id = //label[normalize-space(.)='Novo valor de PV máximos']/@for]"),
      );
      await input.sendKeys("30");
      await click(xpathText("button", "Sobrescrever PV máximos"));
      await find(d, xpathText("p", "PV máximos: 30 (Ajuste manual)."));
      await find(
        d,
        By.xpath(
          "//li[starts-with(normalize-space(.), 'PV máximos: 30 (Ajuste manual) — o valor oficial seria')]",
        ),
      );
      await shot(d, "04k-homebrew");
      await click(xpathText("button", "Voltar ao cálculo de PV máximos"));
      await find(d, xpathText("p", "PV máximos: de volta ao cálculo oficial."));
    });

    await step("ficha em PDF (M24): Imprimir gera o PDF no app e grava a cópia para imprimir", async () => {
      await (await find(d, xpathText("button", "Imprimir"))).click();
      // No Linux de teste pode não haver leitor de PDF; o PDF precisa ter sido gerado e gravado mesmo assim.
      await find(
        d,
        By.xpath(
          "//p[contains(., 'abriu no leitor de PDF') or contains(., 'não foi possível') or contains(., 'Não foi possível')]",
        ),
        60_000,
      );
      const msg = await (
        await find(d, By.xpath("//p[contains(., 'leitor de PDF') or contains(., 'Não foi possível')]"))
      ).getText();
      if (msg.startsWith("Não foi possível gerar")) throw new Error(msg);
      const pdfs = findFiles(dataHome, (f) => f.endsWith(".pdf") && f.includes("impressao"));
      if (pdfs.length !== 1) throw new Error(`esperava 1 PDF em impressao/, achei ${pdfs.length}`);
      const head = readFileSync(pdfs[0]!).subarray(0, 5).toString();
      if (head !== "%PDF-") throw new Error(`arquivo não é PDF: ${head}`);
      await shot(d, "04l-pdf");
    });

    await step(
      "biblioteca de livros (M25): importa (Rust), lê o texto com pdf.js no app e mostra a página",
      async () => {
        const file = join(dataHome, "livro_teste.pdf");
        writeFileSync(file, await sampleBookPdf());
        const imported = (await d.executeAsyncScript(
          "const [path, done] = arguments;" +
            "window.__TAURI_INTERNALS__.invoke('library_import', { path }).then((r) => done({ ok: r }), (e) => done({ err: e }));",
          file,
        )) as { ok?: { title: string }; err?: unknown };
        if (imported.ok?.title !== "livro teste") throw new Error(`importar: ${JSON.stringify(imported)}`);
        await (await find(d, xpathText("button", "Livros"))).click();
        await (await find(d, By.xpath("//button[@aria-label='Ler o texto de livro teste de novo']"))).click();
        await find(
          d,
          By.xpath("//p[contains(., 'texto lido em 3 de 4 páginas') or contains(., 'Não foi possível')]"),
          60_000,
        );
        const msg = await (await find(d, By.xpath("//p[@role='status' or @role='alert']"))).getText();
        if (!msg.includes("texto lido em 3 de 4 páginas")) throw new Error(msg);
        await (await find(d, By.xpath("//button[@aria-label='Ver páginas de livro teste']"))).click();
        await find(
          d,
          By.xpath("//div[contains(@class,'page-text') and contains(., 'Primeira linha da esquerda')]"),
        );
        // Busca (M26): FTS5 no SQLite de verdade, sem acento e com o número da página.
        const box = await find(d, By.xpath("//input[@type='search']"));
        await box.sendKeys("explosao");
        await (await find(d, xpathText("button", "Buscar"))).click();
        await find(d, By.xpath("//p[contains(., '1 página encontrada.')]"));
        await find(d, By.xpath("//mark[contains(., 'explosão')]"));
        await shot(d, "05-livros");
        await (await find(d, xpathText("button", "Voltar"))).click();
      },
    );

    await step(
      "livros (M28): página sem texto desenhada em imagem e lida; imagem e tabelas da página",
      async () => {
        // DNDC_OCR_FAKE: o "reconhecimento" devolve as medidas do PNG recebido; prova que o WebView
        // desenhou a página (pdf.js + canvas, com o CSP do app) e que tudo foi salvo no SQLite.
        await (await find(d, xpathText("button", "Livros"))).click();
        await (
          await find(d, byLabel("Ler as páginas sem texto de livro teste com o reconhecimento do Windows"))
        ).click();
        await find(d, By.xpath("//p[contains(., 'Reconhecimento terminado: texto em 1 de 1')]"), 60_000);
        await (await find(d, By.xpath("//button[@aria-label='Ver páginas de livro teste']"))).click();
        const page = await find(d, By.xpath("//input[@type='number']"));
        const empty = (await d.executeAsyncScript(
          "const done = arguments[arguments.length - 1];" +
            "window.__TAURI_INTERNALS__.invoke('library_list').then(async (books) => {" +
            "  const pages = await window.__TAURI_INTERNALS__.invoke('library_pages', { id: books[0].id });" +
            "  done(pages.filter((p) => p.source === 'ocr').map((p) => [p.number, p.text]));" +
            "}, (e) => done({ err: String(e) }));",
        )) as Array<[number, string]>;
        const [number, text] = empty[0] ?? [0, ""];
        const size = /Imagem (\d+)x(\d+)/.exec(text);
        if (!size || Number(size[1]) < 1000 || Number(size[2]) < 1000)
          throw new Error(`OCR: ${JSON.stringify(empty)}`);
        await page.clear();
        await page.sendKeys(String(number));
        await find(d, By.xpath("//p[contains(., 'Lido de imagem')]"));
        await (await find(d, xpathText("button", "Ver a página como imagem"))).click();
        const img = await find(d, By.xpath("//img[contains(@class,'page-image')]"), 30_000);
        await d.wait(async () => Number(await img.getAttribute("naturalWidth")) > 100, 10_000);
        await page.clear();
        await page.sendKeys("1");
        await (await find(d, xpathText("button", "Tabelas desta página"))).click();
        await find(
          d,
          By.xpath("//p[contains(., 'Nenhuma tabela achada')] | //table[caption[contains(., 'Tabela 1')]]"),
          30_000,
        );
        // M33: conteúdo do livro gravado e lido pelos comandos Rust, só na edição confirmada.
        const content = (await d.executeAsyncScript(
          "const done = arguments[arguments.length - 1]; const inv = window.__TAURI_INTERNALS__.invoke;" +
            "(async () => { const [b] = await inv('library_list');" +
            " const spell = { id: 'livro-raio-de-teste', level: 2 };" +
            " await inv('library_save_content', { id: b.id, items: [{ kind: 'spell', entityId: spell.id, page: 1, data: spell }] });" +
            " const before = await inv('library_content', { edition: '2024' });" +
            " await inv('library_update', { id: b.id, title: b.title, edition: '2024', origin: b.origin });" +
            " const after = await inv('library_content', { edition: '2024' });" +
            " await inv('library_set_content_status', { id: b.id, kind: 'spell', entityId: spell.id, status: 'reviewed' });" +
            " const reviewed = await inv('library_content', { edition: '2024' });" +
            " await inv('library_update', { id: b.id, title: b.title, edition: null, origin: b.origin });" +
            " return [before.length, after.map((c) => c.entityId), reviewed[0].status]; })()" +
            ".then(done, (e) => done({ err: String(e) }));",
        )) as [number, string[], string] | { err: string };
        if (JSON.stringify(content) !== JSON.stringify([0, ["livro-raio-de-teste"], "reviewed"]))
          throw new Error(`conteúdo do livro: ${JSON.stringify(content)}`);
        await shot(d, "05b-livros-imagem");
        await (await find(d, xpathText("button", "Voltar"))).click();
      },
    );

    await step("backups (M27): fazer backup agora, conferir no histórico", async () => {
      await (await find(d, xpathText("button", "Backups"))).click();
      await (await find(d, xpathText("button", "Fazer backup agora"))).click();
      await find(d, By.xpath("//p[contains(., 'Backup feito e conferido')]"), 30_000);
      await (await find(d, By.xpath("//button[starts-with(@aria-label, 'Conferir o backup')]"))).click();
      await find(d, By.xpath("//p[contains(., 'está íntegro')]"), 30_000);
      await shot(d, "06-backups");
      await (await find(d, xpathText("button", "Voltar"))).click();
    });

    await step("acessibilidade (M29): Alt+K abre, texto maior e alto contraste no WebView real", async () => {
      await d.actions().keyDown(Key.ALT).sendKeys("k").keyUp(Key.ALT).perform();
      await find(d, xpathText("h1", "Acessibilidade"));
      await (await find(d, By.xpath("//label[normalize-space(.)='Grande (130%)']"))).click();
      await (await find(d, By.xpath("//label[contains(., 'Alto contraste')]//input"))).click();
      await d.wait(async () => {
        const [size, contrast] = (await d.executeScript(
          "return [getComputedStyle(document.documentElement).fontSize, document.documentElement.dataset.contrast]",
        )) as [string, string];
        return Math.abs(parseFloat(size) - 20.8) < 0.05 && contrast === "high"; // 130% de 16px
      }, 10_000);
      await shot(d, "07-acessibilidade");
      // Volta ao padrão para não mudar as capturas dos próximos passos.
      await (await find(d, By.xpath("//label[normalize-space(.)='Padrão (100%)']"))).click();
      await (await find(d, By.xpath("//label[contains(., 'Alto contraste')]//input"))).click();
      await (await find(d, xpathText("button", "Voltar"))).click();
    });

    await step("sistema (M30): diagnóstico dos bancos reais, registros e instalador assinado", async () => {
      await d.actions().keyDown(Key.ALT).sendKeys("s").keyUp(Key.ALT).perform();
      await find(d, xpathText("h1", "Sistema"));
      await (await find(d, xpathText("button", "Conferir agora"))).click();
      await find(d, By.xpath("//strong[normalize-space(.)='Tudo certo.']"), 30_000);
      await find(d, By.xpath("//li[contains(., 'Perfis e configurações') and contains(., 'íntegro')]"));
      await (await find(d, xpathText("button", "Mostrar últimos registros"))).click();
      await find(d, By.xpath("//pre[contains(., 'diagnóstico:') and contains(., 'bancos conferidos')]"));
      // O comando Rust confere a assinatura do instalador de teste com a chave do projeto.
      const fixture = join(root, "apps/desktop/src-tauri/tests/fixtures/D&D Companion_9.9.9_x64-setup.exe");
      const check = (await d.executeAsyncScript(
        "const done = arguments[arguments.length - 1]; window.__TAURI_INTERNALS__.invoke('update_check', { path: arguments[0] }).then(done, (e) => done({ error: String(e) }));",
        fixture,
      )) as { signature?: string; comparison?: string; error?: string };
      if (check.signature !== "ok" || check.comparison !== "newer") {
        throw new Error(`conferência do instalador: ${JSON.stringify(check)}`);
      }
      await shot(d, "08-sistema");
      await (await find(d, xpathText("button", "Voltar"))).click();
    });

    await step("proteção (M32): liga com PIN, banco criptografado no disco, tranca e destranca", async () => {
      const input = (label: string) =>
        find(d, By.xpath(`//label[normalize-space(.)=${JSON.stringify(label)}]/following-sibling::input`));
      const dbs = () => findFiles(dataHome, (p) => p.endsWith("profile.db") && p.includes("profiles"));
      const plain = () =>
        dbs().filter((p) => readFileSync(p).subarray(0, 15).toString() === "SQLite format 3");
      const before = plain().length;
      await (await find(d, xpathText("button", "Proteção"))).click();
      await find(d, xpathText("h1", "Proteção dos dados"));
      await (await input("PIN")).sendKeys("246810");
      await (await input("Repita o PIN")).sendKeys("246810");
      await (await find(d, By.xpath("//label[contains(., 'Entendi')]"))).click();
      await (await find(d, xpathText("button", "Ligar proteção"))).click();
      await find(d, xpathText("h1", "Seu código de recuperação"), 30_000);
      if (plain().length !== before - 1) throw new Error("o profile.db do perfil continua sem criptografia");
      await shot(d, "09-codigo-de-recuperacao");
      await (await find(d, By.xpath("//label[contains(., 'Guardei o código')]"))).click();
      await (await find(d, xpathText("button", "Concluir"))).click();
      await (await find(d, xpathText("button", "Trancar"))).click();
      await find(d, By.xpath("//h1[contains(., 'está trancado')]"));
      await (await input("PIN")).sendKeys("246810");
      await (await find(d, xpathText("button", "Destrancar"))).click();
      await find(d, xpathText("button", "Trancar"), 30_000);
    });
  } finally {
    await d.quit().catch(() => undefined);
    driver.kill();
    // O app ainda pode estar gravando ao fechar: tenta de novo e, se ainda assim não der, só avisa
    // (é uma pasta temporária; não muda o resultado dos passos).
    try {
      rmSync(dataHome, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
    } catch (e) {
      console.warn(`Aviso: não deu para apagar ${dataHome} agora (${String(e)}).`);
    }
  }

  const failed = results.filter(([, ok]) => !ok);
  console.log(
    `\n${results.length - failed.length}/${results.length} passos passaram. Capturas em ${shotsDir}`,
  );
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  rmSync(dataHome, { recursive: true, force: true });
  process.exit(1);
});

/** Procura arquivos (recursivo) — usado para achar o PDF de impressão na pasta de dados isolada. */
function findFiles(dir: string, match: (path: string) => boolean): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...findFiles(full, match));
    else if (match(full)) out.push(full);
  }
  return out;
}
