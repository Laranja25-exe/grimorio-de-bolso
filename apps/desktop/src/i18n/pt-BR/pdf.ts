export const pdfText = {
  save: "Salvar em PDF",
  print: "Imprimir",
  working: "Gerando…",
  generating: "Gerando o PDF da ficha…",
  saved: (path: string) => `Ficha salva em ${path}.`,
  printOpened: "O PDF abriu no leitor de PDF do Windows. Use Imprimir (Ctrl+P) por lá.",
  failed: (detail: string) => `Não foi possível gerar o PDF: ${detail}`,
  look: "Visual do PDF",
  looks: {
    classic: "Clássico",
    bosque: "Bosque Ancestral",
    arcano: "Arcano Estelar",
    forja: "Forja Anã",
    cripta: "Cripta",
  },
};
