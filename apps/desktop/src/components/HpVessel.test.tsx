// @vitest-environment jsdom
import "../test/setup-dom";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { sharedSlotShape } from "../features/spells/SpellsTab";
import { HpVessel } from "./HpVessel";

describe("Peças dos pacotes temáticos", () => {
  const vessel = (current: number, max: number, poisoned = false) =>
    render(
      <HpVessel current={current} max={max} temporary={0} poisoned={poisoned} />,
    ).container.querySelector("svg")!;

  it("frasco de PV: só desenho (escondido do leitor de tela), marca PV baixo e veneno", () => {
    const svg = vessel(10, 43);
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.dataset.low).toBe("true");
    expect(vessel(31, 43).dataset.low).toBe("false");
    expect(vessel(0, 43).dataset.empty).toBe("true");
    expect(vessel(31, 43, true).dataset.poisoned).toBe("true");
  });

  it("espaços de magia: desenho da classe; Cavaleiro/Trapaceiro como o Mago; multiclasse neutra", () => {
    expect(sharedSlotShape(["druid"])).toBe("leaf");
    expect(sharedSlotShape(["fighter"])).toBe("crystal");
    expect(sharedSlotShape(["paladin"])).toBe("shield");
    expect(sharedSlotShape(["ranger"])).toBe("arrow");
    expect(sharedSlotShape(["druid", "warlock"])).toBe("leaf");
    expect(sharedSlotShape(["druid", "wizard"])).toBe("seed");
  });
});
