export const barbarianText = {
  title: "Fúria",
  inactive: "Fora de Fúria.",
  active: (rounds: number) =>
    rounds > 10
      ? `Em Fúria: até ${Math.ceil(rounds / 10)} minutos (${rounds} rodadas).`
      : `Em Fúria: ${rounds === 1 ? "1 rodada" : `${rounds} rodadas`} restantes.`,
  benefits: (damage: number, strike: string) =>
    `+${damage} no dano de ${strike}, resistência a concussão, cortante e perfurante e vantagem em testes e resistências de Força. Sem magias nem Concentração.`,
  strikeMelee: "ataques corpo a corpo com Força",
  strikeStr: "ataques com Força",
  start: "Entrar em Fúria",
  startFrenzy: "Em frenesi (ataque extra como ação bônus; Exaustão ao terminar)",
  started: "Entrou em Fúria.",
  startedFrenzy: "Entrou em Fúria, em frenesi.",
  concentrationEnded: " A Concentração terminou.",
  conditionsEnded: (names: string) => ` Terminou: ${names}.`,
  end: "Encerrar Fúria",
  ended: "A Fúria terminou.",
  endedExhaustion: "A Fúria terminou: +1 nível de Exaustão (frenesi).",
  endsEarly2014:
    "Ela termina antes se você cair inconsciente ou se o turno acabar sem você ter atacado ou sofrido dano desde o último turno.",
  extend2024:
    "Ela dura até o fim do seu próximo turno; estenda atacando, forçando uma salvaguarda ou com uma Ação Bônus. Acaba com Incapacitado.",
  suspended: (names: string) => `Suspensas enquanto durar a Fúria: ${names}.`,
  reckless: (name: string) => name,
  recklessHint:
    "No primeiro ataque do turno: vantagem nos ataques com Força, e os ataques contra você também têm vantagem.",
  recklessOn: (name: string) =>
    `${name}: vantagem nos seus ataques com Força nesta rodada; ataques contra você têm vantagem até o seu próximo turno.`,
  recklessUsed: (name: string) => `${name} nesta rodada.`,
  relentless: (dc: number) => `Fúria Implacável: CD ${dc} na próxima vez.`,
  relentlessPrompt: (dc: number) =>
    `Fúria Implacável: faça uma resistência de Constituição CD ${dc} para voltar.`,
  rollRelentless: (dc: number) => `Rolar Constituição (CD ${dc})`,
  relentlessPassed: "Passei no teste",
  relentlessFailed: "Falhei no teste",
  relentlessBack: (hp: number) => `Fúria Implacável: voltou com ${hp} PV.`,
  relentlessDown: "Fúria Implacável: falhou. Fica a 0 PV e a Fúria termina.",
  persistent: "Fúria Persistente: recuperar todas as Fúrias",
  persistentHint: "Ao rolar iniciativa, uma vez por descanso longo.",
  persistentDone: "Fúria Persistente: todas as Fúrias de volta.",
  brutal: (dice: string) => `Golpe Brutal: sem a vantagem, +${dice} se acertar`,
  brutalEffects: (two: boolean) => (two ? "Escolha dois efeitos diferentes:" : "Escolha um efeito:"),
  frenzy: (dice: string) => `Frenesi: +${dice} (primeiro acerto com Força do turno)`,
} as const;
