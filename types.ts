export interface Endereco {
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
}

export interface Prestador {
  id: string;
  nome: string;
  cpf: string;
  nitpis?: string;
  endereco?: Endereco;
}

export interface Tomador {
  id: string;
  nome: string;
  documento: string; // CPF ou CNPJ
  endereco?: Endereco;
}

export interface RpaData {
  prestador: Prestador | null;
  tomador: Tomador | null;
  servico: string;
  valorBruto: number;
  dataPagamento: string;
  dependentes: number;
  valorAdiantamento?: number;
  dataAdiantamento?: string;
}

export interface Calculos {
  inss: number;
  irrf: number;
  valorLiquido: number;
  valorLiquidoAPagar: number;
}

export enum EntityType {
  Prestador = 'prestadores',
  Tomador = 'tomadores',
}