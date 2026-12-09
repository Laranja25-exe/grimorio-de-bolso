/*
 * Peças desenhadas que mudam de forma em cada pacote (cantos dos painéis e moldura dos
 * atributos), copiadas das pranchas definitivas do canvas. O Bosque e o Arcano estão em kit.tsx;
 * Forja e Cripta vêm daqui. Conteúdo fixo nosso (não vem do usuário).
 */
export interface PackPiece {
  /** Miolo do SVG do canto (viewBox 0 0 86 86). */
  corner: string;
  /** Miolo do SVG do atributo (viewBox 0 0 116 116); {{rot}} = rotação. */
  seal: string;
}

export const PACK_PIECES: Record<"forja" | "cripta", PackPiece> = {
  forja: {
    corner:
      '<path d="M4 84 V14 Q4 4 14 4 H84" fill="none" stroke="#5c524b" stroke-width="9" stroke-linejoin="round"></path><path d="M4 84 V14 Q4 4 14 4 H84" fill="none" stroke="#a89a8c" stroke-width="2" stroke-opacity=".7" transform="translate(-1.5 -1.5)"></path><g fill="#c9a046" stroke="#3a2a10" stroke-width="1"><circle cx="11" cy="11" r="4.2"></circle><circle cx="11" cy="46" r="3"></circle><circle cx="46" cy="11" r="3"></circle><circle cx="11" cy="76" r="3"></circle><circle cx="76" cy="11" r="3"></circle></g><g fill="#fff2c4" opacity=".8"><circle cx="10" cy="9.8" r="1.3"></circle><circle cx="10.2" cy="45" r=".9"></circle><circle cx="45.2" cy="10" r=".9"></circle></g>',
    seal: '<defs><linearGradient id="tk-forja-shmet" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a8078"></stop><stop offset=".45" stop-color="#4a423c"></stop><stop offset="1" stop-color="#211c19"></stop></linearGradient><linearGradient id="tk-forja-shrim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2c4"></stop><stop offset=".4" stop-color="#c9a046"></stop><stop offset="1" stop-color="#6a4a14"></stop></linearGradient></defs><g transform="rotate({{rot}} 58 58)"><path d="M58 10 L100 22 C101 58 88 88 58 108 C28 88 15 58 16 22 Z" fill="#000" opacity=".4" transform="translate(0 4)"></path><path d="M58 8 L102 20 C103 58 90 90 58 110 C26 90 13 58 14 20 Z" fill="url(#tk-forja-shrim)"></path><path d="M58 15 L95 25 C95 58 84 84 58 101 C32 84 21 58 21 25 Z" fill="url(#tk-forja-shmet)"></path><path d="M58 15 L95 25 C95 58 84 84 58 101 C32 84 21 58 21 25 Z" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="2"></path><g fill="#c9a046" stroke="#3a2a10" stroke-width=".8"><circle cx="30" cy="30" r="3"></circle><circle cx="86" cy="30" r="3"></circle><circle cx="58" cy="94" r="3"></circle></g><path d="M28 32 C40 26 52 22 70 22" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="3" stroke-linecap="round"></path><ellipse cx="58" cy="58" rx="22" ry="20" fill="#ff7a2a" opacity=".1"></ellipse></g>',
  },
  cripta: {
    corner:
      '<path d="M10 60 L10 22" stroke="#d8d2bc" stroke-width="4" stroke-linecap="round"></path><path d="M22 10 L60 10" stroke="#d8d2bc" stroke-width="4" stroke-linecap="round"></path><g fill="#e8e2cc" stroke="#3a3628" stroke-width="1"><circle cx="7" cy="62" r="3.2"></circle><circle cx="13" cy="63" r="3.2"></circle><circle cx="62" cy="7" r="3.2"></circle><circle cx="63" cy="13" r="3.2"></circle></g><path d="M8 8 m-7 0 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0" fill="#e8e2cc" stroke="#3a3628" stroke-width="1"></path><circle cx="5.5" cy="7.5" r="1.8" fill="#1a1c1a"></circle><circle cx="10.5" cy="7.5" r="1.8" fill="#1a1c1a"></circle><path d="M8 18 l-1.4 4 h2.8 Z" fill="#7fe0a0" opacity=".9"></path><circle cx="8" cy="23" r="5" fill="#7fe0a0" opacity=".18"></circle>',
    seal: '<defs><radialGradient id="tk-cripta-stmed" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#6a6a62"></stop><stop offset=".7" stop-color="#3a3c38"></stop><stop offset="1" stop-color="#1c1e1c"></stop></radialGradient></defs><g transform="rotate({{rot}} 58 58)"><circle cx="58" cy="62" r="53" fill="#000" opacity=".4"></circle><circle cx="58" cy="58" r="53" fill="url(#tk-cripta-stmed)" stroke="#8a887c" stroke-width="3"></circle><circle cx="58" cy="58" r="44" fill="none" stroke="#1a1c1a" stroke-opacity=".7" stroke-width="2"></circle><circle cx="58" cy="58" r="47" fill="none" stroke="#a8a498" stroke-opacity=".35" stroke-width="1"></circle><g stroke="#1a1c1a" stroke-opacity=".55" stroke-width="1.6" fill="none" stroke-linecap="round"><path d="M20 30 l9 6 l-2 8"></path><path d="M92 84 l-8 -4 l-6 6"></path><path d="M86 22 l-5 9"></path></g><g fill="#a8a498" opacity=".7"><path d="M58 8 l3 5 h-6 Z"></path><path d="M58 108 l3 -5 h-6 Z"></path><path d="M8 58 l5 3 v-6 Z"></path><path d="M108 58 l-5 3 v-6 Z"></path></g><circle cx="58" cy="58" r="30" fill="#7fe0a0" opacity=".07"></circle></g><path d="M22 42 C30 26 46 16 66 16" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="3" stroke-linecap="round"></path>',
  },
};
