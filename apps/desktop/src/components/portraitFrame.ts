import type { CharacterState } from "@dnd/rules-engine";
import type { CSSProperties } from "react";
import type { PortraitRig } from "./portraitMotion";

export type PortraitFrame = NonNullable<CharacterState["portraitFrame"]>;

/** O quadrado visível em pixels da imagem: o enquadramento salvo ou, sem ele, o quadrado central. */
export function frameSquare(w: number, h: number, frame: PortraitFrame | null) {
  if (!frame) {
    const side = Math.min(w, h);
    return { x: (w - side) / 2, y: (h - side) / 2, side };
  }
  const x = frame.x0 * w;
  const y = frame.y0 * h;
  // Arredondamentos: o lado é o menor dos dois, para continuar quadrado.
  const side = Math.min((frame.x1 - frame.x0) * w, (frame.y1 - frame.y0) * h);
  return { x, y, side };
}

/**
 * Enquadramento com centro (cx, cy em frações da imagem) e aproximação `zoom` (1 = o maior quadrado
 * que cabe). O quadrado nunca sai da imagem: perto da borda, ele encosta nela.
 */
export function makeFrame(w: number, h: number, cx: number, cy: number, zoom: number): PortraitFrame {
  const side = Math.min(w, h) / Math.max(1, zoom);
  const x = Math.max(0, Math.min(w - side, cx * w - side / 2));
  const y = Math.max(0, Math.min(h - side, cy * h - side / 2));
  return { x0: x / w, y0: y / h, x1: (x + side) / w, y1: (y + side) / h };
}

/** Centro e aproximação de um enquadramento, para editar. */
export function frameView(w: number, h: number, frame: PortraitFrame | null) {
  const sq = frameSquare(w, h, frame);
  return { cx: (sq.x + sq.side / 2) / w, cy: (sq.y + sq.side / 2) / h, zoom: Math.min(w, h) / sq.side };
}

/**
 * Estilo da `<img>` (posição absoluta dentro de um quadro quadrado com `overflow: hidden`) para mostrar
 * só o enquadramento: a imagem fica maior que o quadro e deslocada. A proporção da imagem sai do próprio
 * enquadramento (o recorte é quadrado em pixels). Sem enquadramento, nada muda: `object-fit: cover` já
 * mostra o quadrado central.
 *
 * Não usa `object-view-box`: no Chrome/WebView2 ele erra a escala quando o quadro tem cantos
 * arredondados (o círculo do retrato).
 */
export function frameStyle(frame: PortraitFrame | null | undefined): CSSProperties | undefined {
  if (!frame) return undefined;
  const fw = frame.x1 - frame.x0;
  const fh = frame.y1 - frame.y0;
  const pc = (v: number) => `${(v * 100).toFixed(3)}%`;
  return {
    position: "absolute",
    left: pc(-frame.x0 / fw),
    top: pc(-frame.y0 / fh),
    width: pc(1 / fw),
    height: pc(1 / fh),
    maxWidth: "none",
    maxHeight: "none",
    objectFit: "fill",
  };
}

/**
 * Leva as marcas do retrato vivo de um enquadramento para outro, pelo mesmo ponto da imagem. Se
 * alguma marca sair do quadrado novo, ela encosta na borda (o jogador ajusta depois).
 */
export function moveRig(
  rig: PortraitRig,
  w: number,
  h: number,
  from: PortraitFrame | null,
  to: PortraitFrame | null,
): PortraitRig {
  const a = frameSquare(w, h, from);
  const b = frameSquare(w, h, to);
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const map = (p: { x: number; y: number }) => ({
    x: clamp((a.x + p.x * a.side - b.x) / b.side),
    y: clamp((a.y + p.y * a.side - b.y) / b.side),
  });
  return { ...rig, eyes: rig.eyes.map(map), neck: map(rig.neck) };
}

/** Tamanho natural de uma imagem (data URL), para os cálculos acima. */
export async function imageSize(src: string): Promise<{ w: number; h: number }> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return { w: img.naturalWidth, h: img.naturalHeight };
}
