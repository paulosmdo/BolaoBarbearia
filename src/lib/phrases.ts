import type { PrizeStatus } from "./lottery-math";

export const STATUS_PHRASES: Record<PrizeStatus, string> = {
  waiting: "Degradê na régua e fé no concurso 3100. Amanhã ninguém trabalha!",
  live: "Sorteio rolando... ninguém levanta da cadeira, nem pra fazer o pezinho! 👀💈",
  none: "A navalha continua afiada... amanhã tem expediente normal na barbearia 😭💈",
  quadra: "Deu Quadra! Já garante o churrasco, a cerveja gelada e o degradê do ano inteiro! 🍻",
  quina: "É QUINA NA CONTA! Barbeiro já tá olhando Hilux e cobrando o dobro no pezinho! 🔥💸",
  sena: "ESTAMOS MILIONÁRIOS! FECHA A BARBEARIA, LIGA PRO VORCARO E PREPARA O JATINHO! 🛩️🥂💰",
};

export const STATUS_LABEL: Record<PrizeStatus, string> = {
  waiting: "Aguardando sorteio",
  live: "Sorteio em andamento",
  none: "Sem prêmio",
  quadra: "Deu Quadra!",
  quina: "Deu Quina!",
  sena: "DEU SENA!",
};

export const VORCARO_QUOTES = [
  "Patrocínio Master da Resenha",
  "Já separa o jatinho pro pessoal da barbearia",
  "Pezinho agora só no Caribe",
  "Investimento seguro: degradê e Mega da Virada",
];
