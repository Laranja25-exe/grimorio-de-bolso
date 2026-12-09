// @vitest-environment jsdom
import "../../test/setup-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../../app/App";
import { MemoryStorage } from "../../data/memory-storage";

const root = () => document.documentElement;
const v = (name: string) => root().style.getPropertyValue(name);

async function openProfile(storage: MemoryStorage, name = "Rafa") {
  const user = userEvent.setup();
  render(<App storage={storage} />);
  await user.click(await screen.findByRole("button", { name: `Abrir o perfil ${name}` }));
  return user;
}

describe("Aparência (M23)", () => {
  it("estilo, modo e destaque valem na hora e ficam gravados no perfil", async () => {
    const storage = new MemoryStorage();
    const profile = await storage.createProfile("Rafa", null);
    const user = await openProfile(storage);
    await user.click(screen.getByRole("button", { name: "Aparência" }));
    expect(screen.getByRole("heading", { name: "Aparência" })).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: /Fantasia medieval/ }));
    await user.click(screen.getByRole("radio", { name: "Escuro" }));
    await user.click(screen.getByRole("radio", { name: "Esmeralda" }));
    expect(root().dataset.theme).toBe("medieval");
    expect(root().dataset.mode).toBe("dark");
    expect(v("--lapis")).toBe("#7ed3a4");
    expect(v("--font-display")).toContain("IM Fell English");
    expect(await screen.findByText("Aparência salva.")).toBeInTheDocument();
    expect(await storage.getPreference(profile.id, "appearance")).toMatchObject({
      style: "medieval",
      mode: "dark",
      accent: "emerald",
    });

    await user.click(screen.getByRole("button", { name: "Voltar" }));
    expect(screen.queryByRole("heading", { name: "Aparência" })).toBeNull();
  });

  it("cada perfil tem a sua aparência", async () => {
    const storage = new MemoryStorage();
    const ana = await storage.createProfile("Ana", null);
    await storage.createProfile("Bia", null);
    await storage.setPreference(ana.id, "appearance", {
      style: "dark-fantasy",
      mode: "light",
      accent: "theme",
    });
    const user = await openProfile(storage, "Ana");
    await screen.findByRole("button", { name: "Aparência" });
    expect(root().dataset.theme).toBe("dark-fantasy");
    expect(v("--lapis")).toBe("#86192a");
    await user.click(screen.getByRole("button", { name: "Trocar perfil" }));
    await user.click(await screen.findByRole("button", { name: "Abrir o perfil Bia" }));
    await screen.findByRole("button", { name: "Aparência" });
    await new Promise((r) => setTimeout(r, 0));
    expect(root().dataset.theme).toBe("arcana");
  });

  it("cores personalizadas com pouco contraste mostram o aviso; voltar às cores do estilo tira o aviso", async () => {
    const storage = new MemoryStorage();
    await storage.createProfile("Rafa", null);
    const user = await openProfile(storage);
    await user.click(screen.getByRole("button", { name: "Aparência" }));
    await user.click(screen.getByRole("radio", { name: "Claro" }));
    expect(screen.getByText(/Contraste bom/)).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Usar cores personalizadas" }));
    const text = screen.getByLabelText("Texto");
    // jsdom não abre o seletor de cor: o valor é trocado direto, como o seletor faria.
    const { fireEvent } = await import("@testing-library/react");
    fireEvent.input(text, { target: { value: "#dddddd" } });
    fireEvent.change(text, { target: { value: "#dddddd" } });
    expect(await screen.findByText(/Pouco contraste/)).toBeInTheDocument();
    expect(v("--ink")).toBe("#dddddd");
    await user.click(screen.getByRole("button", { name: "Voltar às cores do estilo" }));
    expect(await screen.findByText(/Contraste bom/)).toBeInTheDocument();
    expect(v("--ink")).toBe("#1b2233");
  });
});
