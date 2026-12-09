/**
 * Contorno e faixa do líquido de cada recipiente de PV (viewBox 0 0 120 162). Compartilhado pela
 * ficha (`flasks.tsx`) e pela ficha em PDF, para o desenho ser o mesmo nos dois.
 */
export const VESSEL_SHAPES = {
  bosque: {
    body: "M50 16 H70 V52 C92 60 108 78 108 104 C108 131 86 152 60 152 C34 152 12 131 12 104 C12 78 28 60 50 52 Z",
    top: 58,
    bottom: 150,
  },
  arcano: { body: "M52 30 H68 V44 L94 66 V124 L60 156 L26 124 V66 L52 44 Z", top: 50, bottom: 156 },
  forja: {
    body: "M50 24 H70 V36 L92 50 Q102 54 102 64 V140 Q102 152 90 152 H30 Q18 152 18 140 V64 Q18 54 28 50 L50 36 Z",
    top: 52,
    bottom: 152,
  },
  cripta: {
    body: "M52 22 H68 V44 C90 48 104 66 104 90 C104 108 96 118 88 122 V140 Q88 150 78 150 H42 Q32 150 32 140 V122 C24 118 16 108 16 90 C16 66 30 48 52 44 Z",
    top: 48,
    bottom: 150,
  },
} as const;
