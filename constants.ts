// Valores e tabelas para 2025 (a partir de Maio)
export const INSS_TETO = 8157.41;
export const INSS_ALIQUOTA_AUTONOMO = 0.11;
export const INSS_MAX_CONTRIBUICAO = INSS_TETO * INSS_ALIQUOTA_AUTONOMO;

export const IRRF_TABELA = [
  { limite: 2428.80, aliquota: 0, deducao: 0 },
  { limite: 2826.65, aliquota: 0.075, deducao: 182.16 },
  { limite: 3751.05, aliquota: 0.15, deducao: 394.16 },
  { limite: 4664.68, aliquota: 0.225, deducao: 675.49 },
  { limite: Infinity, aliquota: 0.275, deducao: 908.73 },
];

export const DEDUCAO_DEPENDENTE = 189.59;
export const DESCONTO_SIMPLIFICADO = 607.20;
