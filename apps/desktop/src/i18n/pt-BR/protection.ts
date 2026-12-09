import type { SecretKind } from "../../data/storage";

/** Textos da proteção dos dados (M32). */
export const protectionText = {
  open: "Proteção",
  lock: "Trancar",
  lockHelp: "Tranca o perfil agora. Para abrir de novo, use a senha ou o PIN.",
  title: "Proteção dos dados",
  back: "Voltar",
  intro: (profile: string) =>
    `Com a proteção ligada, os personagens, as rolagens, as preferências e os retratos do perfil ${profile} ficam criptografados no computador. Sem a senha ou o PIN, ninguém consegue abrir esses dados, nem copiando os arquivos.`,
  booksOut: "Os livros da biblioteca não entram: eles continuam abertos para todos os perfis.",
  kinds: { password: "Senha", pin: "PIN (só números)" } satisfies Record<SecretKind, string>,
  kindLegend: "Como você quer destrancar",
  secret: (kind: SecretKind) => (kind === "pin" ? "PIN" : "Senha"),
  secretHelp: (kind: SecretKind) =>
    kind === "pin" ? "De 6 a 12 números." : "Pelo menos 8 caracteres. Uma frase curta é fácil de lembrar.",
  confirm: (kind: SecretKind) => (kind === "pin" ? "Repita o PIN" : "Repita a senha"),
  mismatch: "Os dois campos não estão iguais.",
  warning:
    "Se você esquecer a senha ou o PIN e também perder o código de recuperação, os dados deste perfil não abrem mais. Não existe outro jeito de recuperar: nem o app consegue.",
  understood: "Entendi. Vou guardar o código de recuperação num lugar seguro.",
  enable: "Ligar proteção",
  enabling: "Criptografando os dados…",
  codeTitle: "Seu código de recuperação",
  codeText:
    "Ele abre o perfil se você esquecer a senha ou o PIN, inclusive em outro computador (por exemplo, ao restaurar um backup). Esta é a única vez que ele aparece.",
  codeWhere: "Anote no papel ou salve num arquivo fora deste computador (um pendrive, por exemplo).",
  copy: "Copiar",
  copied: "Copiado.",
  saveFile: "Salvar em arquivo",
  saveFileTitle: "Salvar o código de recuperação",
  savedFile: (path: string) => `Salvo em ${path}.`,
  fileText: (profile: string, code: string) =>
    `Grimório de Bolso: código de recuperação do perfil "${profile}"\n\n${code}\n\nGuarde fora deste computador. Ele abre o perfil se você esquecer a senha ou o PIN.\n`,
  codeKept: "Guardei o código",
  done: "Concluir",
  on: (kind: SecretKind) => `Proteção ligada (${kind === "pin" ? "PIN" : "senha"}).`,
  tiedToWindows:
    "A senha só funciona nesta conta do Windows. Em outro computador, use o código de recuperação.",
  backupsNote:
    "Backups feitos daqui em diante saem criptografados. Os backups automáticos deste computador foram convertidos. Cópias antigas no pendrive ou backups manuais feitos antes continuam sem proteção: apague-as se quiser.",
  autoLock: "Trancar sozinho depois de ficar parado",
  autoLockOptions: { 5: "5 minutos", 15: "15 minutos", 30: "30 minutos", 60: "1 hora", 0: "Nunca" } as Record<
    number,
    string
  >,
  autoLockSaved: "Tempo para trancar salvo.",
  change: "Trocar senha ou PIN",
  current: "Senha ou PIN atual",
  newKind: "Novo tipo",
  changeSave: "Trocar",
  changed: "Senha ou PIN trocado.",
  newCode: "Gerar novo código de recuperação",
  newCodeHelp: "O código anterior deixa de valer. Use se você perdeu o código ou acha que alguém o viu.",
  newCodeGo: "Gerar código novo",
  disable: "Desligar proteção",
  disableHelp:
    "Os dados voltam a ficar sem criptografia neste computador, e os backups automáticos daqui também.",
  disableGo: "Desligar",
  disabled: "Proteção desligada.",
  failed: (msg: string) => `Não deu certo: ${msg}`,
  working: "Um momento…",
  // Tela de destrancar
  unlockTitle: (profile: string) => `${profile} está trancado`,
  unlockIntro: "Os dados deste perfil estão protegidos.",
  unlock: "Destrancar",
  unlocking: "Conferindo…",
  cancel: "Voltar aos perfis",
  wait: (s: number) => `Muitas tentativas erradas. Espere ${s} s para tentar de novo.`,
  forgot: "Esqueci a senha ou o PIN",
  recoverTitle: "Usar o código de recuperação",
  recoverIntro: "Digite o código de 24 caracteres. Depois, escolha uma senha ou PIN novo.",
  code: "Código de recuperação",
  codeHelp: "Pode digitar com ou sem os traços, em maiúsculas ou minúsculas.",
  recover: "Destrancar e definir nova senha ou PIN",
  backToSecret: "Voltar para a senha ou o PIN",
  lockedNotice: "Perfil trancado por ficar parado.",
  protectedTag: "protegido",
};
