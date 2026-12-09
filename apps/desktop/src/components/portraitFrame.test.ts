import { describe, expect, it } from "vitest";
import { frameSquare, frameStyle, frameView, makeFrame, moveRig } from "./portraitFrame";
import { DEFAULT_RIG, middleColor, pickSkin } from "./portraitMotion";

describe("enquadramento do retrato", () => {
  it("sem enquadramento é o quadrado central, como antes", () => {
    expect(frameSquare(1080, 1274, null)).toEqual({ x: 0, y: 97, side: 1080 });
    expect(frameStyle(null)).toBeUndefined();
  });

  it("aproximar faz um quadrado menor em volta do centro escolhido, sem sair da imagem", () => {
    const f = makeFrame(1080, 1274, 0.3, 0.2, 3);
    const sq = frameSquare(1080, 1274, f);
    expect(sq.side).toBeCloseTo(360);
    expect(sq.x).toBeCloseTo(0.3 * 1080 - 180);
    expect(sq.y).toBeCloseTo(0.2 * 1274 - 180);
    // Perto da borda, encosta nela.
    const edge = makeFrame(1080, 1274, 0.01, 0.99, 2);
    expect(edge.x0).toBe(0);
    expect(edge.y1).toBeCloseTo(1);
    // Ida e volta: o centro e a aproximação voltam iguais.
    const v = frameView(1080, 1274, f);
    expect(v.cx).toBeCloseTo(0.3);
    expect(v.cy).toBeCloseTo(0.2);
    expect(v.zoom).toBeCloseTo(3);
  });

  it("estilo da imagem: maior que o quadro e deslocada até o enquadramento", () => {
    const style = frameStyle({ x0: 0.1, y0: 0.2, x1: 0.5, y1: 0.6 }) as Record<string, string>;
    expect(style).toMatchObject({ left: "-25.000%", top: "-50.000%", width: "250.000%", height: "250.000%" });
  });

  it("as marcas do retrato vivo acompanham o mesmo ponto da imagem", () => {
    const rig = {
      ...DEFAULT_RIG,
      eyes: [
        { x: 0.244, y: 0.158 },
        { x: 0.334, y: 0.123 },
      ],
      neck: { x: 0.307, y: 0.299 },
    };
    const to = makeFrame(1080, 1274, 0.3, 0.22, 3);
    const moved = moveRig(rig, 1080, 1274, null, to);
    // O olho da esquerda (262 px, 268 px na imagem) continua no mesmo lugar da imagem.
    const sq = frameSquare(1080, 1274, to);
    expect(sq.x + moved.eyes[0]!.x * sq.side).toBeCloseTo(0.244 * 1080);
    expect(sq.y + moved.eyes[0]!.y * sq.side).toBeCloseTo(97 + 0.158 * 1080);
    // E volta ao original.
    const back = moveRig(moved, 1080, 1274, to, null);
    expect(back.neck.x).toBeCloseTo(0.307);
    expect(back.neck.y).toBeCloseTo(0.299);
  });
});

describe("cor da pálpebra", () => {
  it("fica com a pele e ignora cabelo rosa, cílios e fundo", () => {
    const skin: [number, number, number] = [244, 200, 180];
    const hair: [number, number, number] = [238, 150, 165];
    const lash: [number, number, number] = [40, 20, 25];
    const sky: [number, number, number] = [70, 90, 150];
    const px = [
      ...Array(12).fill(skin),
      ...Array(20).fill(hair),
      ...Array(8).fill(lash),
      ...Array(8).fill(sky),
    ];
    expect(pickSkin(px)).toBe("#f4c8b4");
  });

  it("sem pele reconhecível, usa o meio de todos", () => {
    expect(pickSkin([[10, 10, 10]])).toBe("#0a0a0a");
    expect(pickSkin([])).toBeNull();
  });

  it("conta-gotas: média do meio, sem o traço preto do desenho", () => {
    const skin: [number, number, number] = [240, 196, 176];
    const line: [number, number, number] = [20, 10, 10];
    expect(middleColor([...Array(7).fill(skin), line, line])).toBe("#f0c4b0");
  });
});
