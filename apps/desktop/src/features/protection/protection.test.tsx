// @vitest-environment jsdom
import "../../test/setup-dom";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../../app/App";
import { MemoryStorage } from "../../data/memory-storage";
import { StorageError } from "../../data/storage";

async function setup(fake = false) {
  const storage = new MemoryStorage();
  const profile = await storage.createProfile("Rafa", null);
  const user = userEvent.setup(fake ? { advanceTimers: (ms) => vi.advanceTimersByTime(ms) } : {});
  render(<App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: "Abrir o perfil Rafa" }));
  await user.click(await screen.findByRole("button", { name: "Proteção" }));
  await screen.findByRole("heading", { name: "Proteção dos dados" });
  return { storage, user, profile };
}

/** Liga a proteção pela tela, com PIN, e devolve o código mostrado. */
async function enable(user: ReturnType<typeof userEvent.setup>, pin = "246810") {
  await user.type(screen.getByLabelText("PIN"), pin);
  await user.type(screen.getByLabelText("Repita o PIN"), pin);
  const go = screen.getByRole("button", { name: "Ligar proteção" });
  expect(go).toBeDisabled(); // falta o "Entendi"
  await user.click(screen.getByRole("checkbox", { name: /Entendi/ }));
  await user.click(go);
  await screen.findByRole("heading", { name: "Seu código de recuperação" });
  const code = screen.getByLabelText("Código de recuperação").textContent!;
  expect(code).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){5}[0-9A-HJKMNP-TV-Z]{4}$/);
  expect(screen.getByRole("button", { name: "Concluir" })).toBeDisabled();
  await user.click(screen.getByRole("checkbox", { name: "Guardei o código" }));
  await user.click(screen.getByRole("button", { name: "Concluir" }));
  await screen.findByText("Proteção ligada (PIN).");
  return code;
}

afterEach(() => {
  vi.useRealTimers();
});

describe("Proteção dos dados (M32)", () => {
  it("liga com PIN, mostra o código uma vez, tranca e destranca", async () => {
    const { storage, user, profile } = await setup();
    // PIN com letras não entra; PINs diferentes avisam.
    await user.type(screen.getByLabelText("PIN"), "12ab34");
    expect(screen.getByLabelText("PIN")).toHaveValue("1234");
    await user.clear(screen.getByLabelText("PIN"));
    await user.type(screen.getByLabelText("PIN"), "123456");
    await user.type(screen.getByLabelText("Repita o PIN"), "123457");
    expect(screen.getByText("Os dois campos não estão iguais.")).toBeInTheDocument();
    await user.clear(screen.getByLabelText("PIN"));
    await user.clear(screen.getByLabelText("Repita o PIN"));

    await enable(user);
    expect((await storage.protectionStatus(profile.id)).protected).toBe(true);

    await user.click(screen.getByRole("button", { name: "Trancar" }));
    await screen.findByRole("heading", { name: "Rafa está trancado" });
    await expect(storage.listCharacters(profile.id, false)).rejects.toThrow(StorageError);

    await user.type(screen.getByLabelText("PIN"), "000000");
    await user.click(screen.getByRole("button", { name: "Destrancar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("senha ou PIN incorreto");
    await user.type(screen.getByLabelText("PIN"), "246810");
    await user.click(screen.getByRole("button", { name: "Destrancar" }));
    await screen.findByRole("button", { name: "Trancar" });
    expect(await storage.listCharacters(profile.id, false)).toEqual([]);
  });

  it("esqueci o PIN: o código de recuperação abre e define uma senha nova", async () => {
    const { storage, user, profile } = await setup();
    const code = await enable(user);
    await user.click(screen.getByRole("button", { name: "Trocar perfil" }));
    // Na lista o perfil aparece como protegido e, ao abrir, pede o segredo.
    await user.click(await screen.findByRole("button", { name: /Abrir o perfil Rafa\s+protegido/ }));
    await user.click(await screen.findByRole("button", { name: "Esqueci a senha ou o PIN" }));
    await user.type(screen.getByLabelText("Código de recuperação"), code.toLowerCase().replaceAll("-", " "));
    await user.click(screen.getByRole("radio", { name: "Senha" }));
    await user.type(screen.getByLabelText("Senha", { selector: "input[type=password]" }), "uma senha nova");
    await user.type(screen.getByLabelText("Repita a senha"), "uma senha nova");
    await user.click(screen.getByRole("button", { name: "Destrancar e definir nova senha ou PIN" }));
    await screen.findByRole("button", { name: "Trancar" });
    expect((await storage.protectionStatus(profile.id)).kind).toBe("password");
  });

  it("tranca sozinho depois do tempo parado (padrão 15 min)", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { user } = await setup(true);
    await enable(user);
    await user.click(screen.getByRole("button", { name: "Voltar" }));
    await act(async () => {
      vi.advanceTimersByTime(14 * 60_000);
    });
    expect(screen.queryByRole("heading", { name: "Rafa está trancado" })).toBeNull();
    await act(async () => {
      vi.advanceTimersByTime(2 * 60_000);
    });
    await screen.findByRole("heading", { name: "Rafa está trancado" });
    expect(screen.getByText("Perfil trancado por ficar parado.")).toBeInTheDocument();
  });

  it("troca o PIN, muda o tempo para trancar e desliga", async () => {
    const { storage, user, profile } = await setup();
    await enable(user);
    await user.selectOptions(screen.getByLabelText("Trancar sozinho depois de ficar parado"), "Nunca");
    expect(await screen.findByText("Tempo para trancar salvo.")).toBeInTheDocument();
    expect(await storage.getPreference(profile.id, "protection.auto-lock-minutes")).toBe(0);

    const change = screen.getByRole("form", { name: "Trocar senha ou PIN" });
    await user.type(change.querySelector("input")!, "246810");
    const inputs = change.querySelectorAll("input[type=password]");
    await user.type(inputs[1]!, "135790");
    await user.type(inputs[2]!, "135790");
    await user.click(screen.getByRole("button", { name: "Trocar" }));
    expect(await screen.findByText("Senha ou PIN trocado.")).toBeInTheDocument();

    const off = screen.getByRole("form", { name: "Desligar proteção" });
    await user.type(off.querySelector("input")!, "135790");
    await user.click(screen.getByRole("button", { name: "Desligar" }));
    expect(await screen.findByText("Proteção desligada.")).toBeInTheDocument();
    expect((await storage.protectionStatus(profile.id)).protected).toBe(false);
    expect(screen.queryByRole("button", { name: "Trancar" })).toBeNull();
  });
});
