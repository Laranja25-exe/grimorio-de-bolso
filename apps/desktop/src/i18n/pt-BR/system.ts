import type { InstallerCheck } from "../../data/storage";

export const systemText = {
  open: "Sistema",
  title: "Sistema",
  back: "Voltar",

  about: "Sobre o app",
  creditsTitle: "Créditos dos ícones",
  creditsIntro:
    "Os ícones de habilidades, espécies, talentos, armas e itens dos visuais temáticos são desenhos do game-icons.net (https://game-icons.net), com cor, relevo e moldura do Grimório de Bolso.",
  creditsLicense:
    "Licença Creative Commons Atribuição 3.0 (CC BY 3.0, https://creativecommons.org/licenses/by/3.0/). Os desenhos de Zeromancer são de domínio público (CC0).",
  creditsBy: (name: string) => `Ícones de ${name}`,
  creditsCount: (n: number) => (n === 1 ? "1 desenho" : `${n} desenhos`),
  creditsCc0: "CC0",
  version: "Versão",
  versionBuild: (version: string, build: string) => `${version} (build ${build})`,
  system: "Sistema operacional",
  dataDir: "Pasta de dados",
  updated: (from: string, to: string) =>
    `Atualizado da versão ${from} para a ${to}. Seus dados foram mantidos.`,
  dismiss: "Fechar aviso",

  update: "Atualizar o app",
  updateIntro:
    "Baixe o instalador novo na página de versões do projeto no GitHub, junto com o arquivo .sig de mesmo nome, e coloque os dois na mesma pasta. O app confere se o instalador é legítimo antes de usar.",
  pickInstaller: "Escolher instalador baixado",
  checking: "Conferindo o instalador…",
  signature: {
    ok: "Assinatura conferida: o instalador é do projeto e não foi alterado.",
    missing: "Falta o arquivo .sig ao lado do instalador. Baixe os dois arquivos da mesma versão.",
    invalid: "A assinatura não confere: o arquivo foi alterado ou não é do projeto. Não use este instalador.",
  } satisfies Record<InstallerCheck["signature"], string>,
  comparison: {
    newer: (v: string, cur: string) => `Versão ${v} (você usa a ${cur}).`,
    same: (v: string) => `É a mesma versão que você usa (${v}): dá para reinstalar.`,
    older: (v: string, cur: string) =>
      `Versão ${v} é mais antiga que a sua (${cur}). Voltar de versão não é permitido: os dados da versão nova podem não abrir na antiga.`,
    unknown: () => "Não foi possível ler a versão no nome do arquivo. Use o arquivo com o nome original.",
  },
  install: "Fazer backup e instalar",
  installHint:
    "Antes de instalar, o app faz um backup conferido de todos os perfis. Depois abre o instalador e fecha. Se a instalação falhar, a versão atual e os backups continuam no computador.",
  installing: "Fazendo backup de todos os perfis…",
  installed: (n: number) =>
    `Backup de ${n} ${n === 1 ? "perfil" : "perfis"} feito. O instalador foi aberto; o app vai fechar.`,

  diagnostics: "Diagnóstico",
  diagnosticsIntro:
    "Confere os bancos de dados (integridade e versão), o conteúdo das regras e o motor de cálculo. Só lê: nada é alterado.",
  run: "Conferir agora",
  running: "Conferindo…",
  allOk: "Tudo certo.",
  problems: (n: number) => `${n} ${n === 1 ? "problema encontrado" : "problemas encontrados"}.`,
  ok: "OK",
  fail: "Problema",
  modules: "Módulos",
  moduleNames: {
    "content-2014": "Conteúdo D&D 2014 (SRD 5.1)",
    "content-2024": "Conteúdo D&D 2024 (SRD 5.2.1)",
    engine: "Motor de regras",
    random: "Aleatoriedade das rolagens",
  },
  databases: "Bancos de dados",
  dbNames: { app: "Perfis e configurações", library: "Biblioteca de livros" },
  dbProfile: (name: string) => `Perfil ${name}`,
  dbDetail: (version: string, records: number | null, size: string) =>
    `versão ${version} · ${records ?? "?"} ${records === 1 ? "registro" : "registros"} · ${size}`,
  integrityOk: "íntegro",
  fkProblems: (n: number) => `${n} referências quebradas`,
  folders: "Pastas",
  folderNames: { profiles: "Perfis", books: "Livros", backups: "Backups do app", trash: "Lixeira" },
  folderDetail: (files: number, size: string) => `${files} ${files === 1 ? "arquivo" : "arquivos"}, ${size}`,

  orphans: "Retratos sem uso",
  orphansNone: "Nenhum retrato sem uso.",
  orphansFound: (files: number, size: string) =>
    `${files} ${files === 1 ? "retrato que nenhuma ficha usa" : "retratos que nenhuma ficha usa"} (${size}), há mais de um dia.`,
  orphansClean: "Mover para a lixeira do app",
  orphansHint: "Ficam na pasta trash dos dados do app; dá para recuperar à mão.",
  orphansCleaned: (n: number) =>
    `${n} ${n === 1 ? "retrato movido" : "retratos movidos"} para a lixeira do app.`,

  logs: "Registros (logs)",
  logsIntro:
    "O app registra erros, avisos e operações importantes. Senhas, chaves e o conteúdo das fichas nunca entram nos registros.",
  debug: "Depuração ampliada",
  debugHint: "Registra mais detalhes para investigar um problema. Deixe desligada no dia a dia.",
  showLogs: "Mostrar últimos registros",
  noLogs: "Nenhum registro ainda.",
  logsLabel: "Últimos registros",
  export: "Exportar relatório técnico",
  exportHint:
    "Um arquivo de texto com o diagnóstico e os últimos registros, para enviar a quem for ajudar. Não leva nomes de perfis nem de personagens.",
  exportTitle: "Salvar relatório técnico",
  exported: (path: string) => `Relatório salvo em ${path}.`,
  error: (msg: string) => `Não foi possível: ${msg}`,
};
