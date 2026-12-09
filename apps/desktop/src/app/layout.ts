import { createContext, useContext } from "react";

/** Formato da ficha escolhido pelo estilo do perfil (themes.ts → `sheetLayoutOf`). */
export const SheetLayoutContext = createContext<"classic" | "themed">("classic");
export const useSheetLayout = () => useContext(SheetLayoutContext);

/** Pacote de peças da ficha temática (cantos, atributos, dado…), pelo estilo (themes.ts → `sheetPackOf`). */
export type SheetPack = "bosque" | "arcano" | "forja" | "cripta";
export const SheetPackContext = createContext<SheetPack>("bosque");
export const usePack = () => useContext(SheetPackContext);
