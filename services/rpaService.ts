import { RpaData, Calculos, Prestador, Tomador, Endereco } from '../types';
import { INSS_ALIQUOTA_AUTONOMO, INSS_MAX_CONTRIBUICAO, IRRF_TABELA, DEDUCAO_DEPENDENTE, DESCONTO_SIMPLIFICADO } from '../constants';
import { GoogleGenAI } from '@google/genai';

// Since we are loading jspdf from CDN, we need to declare it globally
declare const jspdf: any;

export const validateCPF = (cpf: string): boolean => {
  cpf = cpf.replace(/[^\d]+/g, '');
  if (cpf.length !== 11 || !!cpf.match(/(\d)\1{10}/)) return false;
  const cpfDigits = cpf.split('').map(el => +el);
  const rest = (count: number): number => {
    return (cpfDigits.slice(0, count - 12)
      .reduce((soma, el, index) => soma + el * (count - index), 0) * 10) % 11 % 10;
  };
  return rest(10) === cpfDigits[9] && rest(11) === cpfDigits[10];
};

export const validateCNPJ = (cnpj: string): boolean => {
    cnpj = cnpj.replace(/[^\d]+/g, '');
    if (cnpj.length !== 14 || !!cnpj.match(/(\d)\1{13}/)) return false;

    let tamanho = cnpj.length - 2;
    let numeros = cnpj.substring(0, tamanho);
    let digitos = cnpj.substring(tamanho);
    let soma = 0;
    let pos = tamanho - 7;

    for (let i = tamanho; i >= 1; i--) {
        soma += parseInt(numeros.charAt(tamanho - i)) * pos--;
        if (pos < 2) pos = 9;
    }

    let resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
    if (resultado !== parseInt(digitos.charAt(0))) return false;

    tamanho = tamanho + 1;
    numeros = cnpj.substring(0, tamanho);
    soma = 0;
    pos = tamanho - 7;
    for (let i = tamanho; i >= 1; i--) {
        soma += parseInt(numeros.charAt(tamanho - i)) * pos--;
        if (pos < 2) pos = 9;
    }

    resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
    return resultado === parseInt(digitos.charAt(1));
};


export const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

export const formatCPF = (cpf: string) => {
    const cleaned = cpf.replace(/\D/g, '');
    return cleaned.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

export const formatCNPJ = (cnpj: string) => {
    const cleaned = cnpj.replace(/\D/g, '');
    return cleaned.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
}

export const calculateTaxes = (valorBruto: number, dependentes: number = 0, valorAdiantamento: number = 0): Calculos => {
  if (valorBruto <= 0) {
    return { inss: 0, irrf: 0, valorLiquido: 0, valorLiquidoAPagar: 0 };
  }

  const inss = Math.min(valorBruto * INSS_ALIQUOTA_AUTONOMO, INSS_MAX_CONTRIBUICAO);
  
  const deducaoPrevidenciaria = Math.max(inss, DESCONTO_SIMPLIFICADO);
  
  const deducaoDependentes = dependentes * DEDUCAO_DEPENDENTE;

  const baseCalculoIRRF = valorBruto - deducaoPrevidenciaria - deducaoDependentes;
  
  let irrf = 0;
  if (baseCalculoIRRF > 0) {
      for (const faixa of IRRF_TABELA) {
        if (baseCalculoIRRF <= faixa.limite) {
          irrf = baseCalculoIRRF * faixa.aliquota - faixa.deducao;
          break;
        }
      }
  }
  irrf = Math.max(0, irrf);

  const valorLiquido = valorBruto - inss - irrf;
  const valorLiquidoAPagar = valorLiquido - valorAdiantamento;

  return {
    inss: parseFloat(inss.toFixed(2)),
    irrf: parseFloat(irrf.toFixed(2)),
    valorLiquido: parseFloat(valorLiquido.toFixed(2)),
    valorLiquidoAPagar: parseFloat(valorLiquidoAPagar.toFixed(2)),
  };
};

const formatAddress = (endereco?: Endereco): string => {
    if (!endereco || !endereco.cep) return 'Endereço não informado';
    const parts = [
        endereco.logradouro,
        endereco.numero ? `nº ${endereco.numero}` : null,
        endereco.complemento,
        endereco.bairro,
        endereco.cidade ? `${endereco.cidade} - ${endereco.uf}` : null,
        endereco.cep ? `CEP: ${endereco.cep}` : null,
    ];
    return parts.filter(Boolean).join(', ');
};

export const generatePdf = (rpaData: RpaData, calculos: Calculos) => {
  const { prestador, tomador, servico, valorBruto, dataPagamento, dependentes, valorAdiantamento, dataAdiantamento } = rpaData;
  if (!prestador || !tomador) return;

  const doc = new jspdf.jsPDF();
  
  doc.setFontSize(18);
  doc.text('Recibo de Pagamento a Autônomo (RPA)', 105, 20, { align: 'center' });

  doc.setFontSize(12);
  doc.text(`Data do Pagamento: ${new Date(dataPagamento + 'T00:00:00').toLocaleDateString('pt-BR')}`, 105, 30, { align: 'center' });

  // Tomador
  (doc as any).autoTable({
    startY: 40,
    head: [['Dados do Tomador do Serviço (Fonte Pagadora)']],
    body: [
      [`Nome/Razão Social: ${tomador.nome}`],
      [`CNPJ/CPF: ${tomador.documento.length > 11 ? formatCNPJ(tomador.documento) : formatCPF(tomador.documento)}`],
      [`Endereço: ${formatAddress(tomador.endereco)}`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [220, 220, 220], textColor: [0,0,0], fontStyle: 'bold' },
  });

  // Prestador
  const prestadorBody = [
      [`Nome: ${prestador.nome}`],
      [`CPF: ${formatCPF(prestador.cpf)}`],
  ];

  if (prestador.nitpis) {
      prestadorBody.push([`NIT/PIS: ${prestador.nitpis}`]);
  }

  prestadorBody.push([`Endereço: ${formatAddress(prestador.endereco)}`]);

  (doc as any).autoTable({
    startY: (doc as any).autoTable.previous.finalY + 10,
    head: [['Dados do Prestador do Serviço (Autônomo)']],
    body: prestadorBody,
    theme: 'grid',
    headStyles: { fillColor: [220, 220, 220], textColor: [0,0,0], fontStyle: 'bold' },
  });

  // Detalhes do Pagamento
    const detalhesBody = [
        [`Descrição do Serviço: ${servico}`],
        [`Nº de Dependentes para IRRF: ${dependentes}`],
    ];

    if (valorAdiantamento && valorAdiantamento > 0 && dataAdiantamento) {
        detalhesBody.push([`Adiantamento recebido em ${new Date(dataAdiantamento + 'T00:00:00').toLocaleDateString('pt-BR')}`])
    }


  (doc as any).autoTable({
      startY: (doc as any).autoTable.previous.finalY + 10,
      head: [['Detalhamento do Pagamento']],
      body: detalhesBody,
      theme: 'grid',
      headStyles: { fillColor: [220, 220, 220], textColor: [0,0,0], fontStyle: 'bold' },
  });

  // Valores
  const valoresBody = [
      ['Valor Bruto do Serviço', formatCurrency(valorBruto)],
      ['(-) Desconto INSS (11%)', formatCurrency(calculos.inss)],
      ['(-) Desconto IRRF', formatCurrency(calculos.irrf)],
      ['(=) Valor Líquido do Serviço', formatCurrency(calculos.valorLiquido)],
  ];

  if (valorAdiantamento && valorAdiantamento > 0) {
      valoresBody.push(['(-) Adiantamento Recebido', formatCurrency(valorAdiantamento)]);
  }

  valoresBody.push(['(=) Valor Líquido a Pagar', formatCurrency(calculos.valorLiquidoAPagar)]);

  (doc as any).autoTable({
    startY: (doc as any).autoTable.previous.finalY + 10,
    head: [['Descrição', 'Valor (R$)']],
    body: valoresBody,
    theme: 'striped',
    headStyles: { fillColor: [220, 220, 220], textColor: [0,0,0], fontStyle: 'bold' },
    bodyStyles: { fontStyle: 'bold' },
    didParseCell: (data: any) => {
        if (data.section === 'body' && data.row.index === valoresBody.length - 1) {
            data.cell.styles.fillColor = '#e0f2fe';
            data.cell.styles.textColor = '#0c4a6e';
        }
    }
  });

  const finalY = (doc as any).autoTable.previous.finalY;
  
  doc.setFontSize(10);
  doc.text('Declaro ter recebido o valor líquido descrito neste recibo, referente aos serviços prestados.', 20, finalY + 20);

  doc.line(60, finalY + 50, 150, finalY + 50);
  doc.text(prestador.nome, 105, finalY + 55, { align: 'center' });
  doc.text('Assinatura do Prestador', 105, finalY + 60, { align: 'center' });

  doc.save(`RPA-${prestador.nome.split(' ')[0]}-${dataPagamento}.pdf`);
};

/**
 * Chama a IA para sugerir uma descrição de serviço.
 * @param contexto Uma string com o contexto (ex: "Prestador: Nome, Tomador: Nome")
 * @returns Uma string com a sugestão.
 */
export const sugerirDescricaoComIA = async (contexto: string): Promise<string> => {
    try {
        if (!process.env.API_KEY) {
            return "Funcionalidade de IA indisponível. Chave de API não configurada.";
        }
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

        const prompt = `Você é um assistente especialista em criar descrições para Recibos de Pagamento a Autônomo (RPA) no Brasil. Sua tarefa é gerar uma descrição de serviço profissional, clara e concisa com base no contexto fornecido.
A descrição deve ser formal e adequada para um documento legal.
Retorne APENAS o texto da descrição, sem nenhuma introdução, observação ou formatação como aspas ou markdown.

Contexto:
${contexto}

Exemplos de boas descrições:
- "Prestação de serviços de consultoria em tecnologia da informação, conforme contrato."
- "Desenvolvimento e implementação de sistema de gestão de estoque."
- "Serviços de tradução juramentada de documentos do inglês para o português."

Gere a descrição agora:`;
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        const text = response.text.trim();
        
        // Remove potential quotation marks from start and end
        return text.replace(/^["']|["']$/g, "");

    } catch (error) {
        console.error("Erro ao chamar a IA:", error);
        // Retorna uma mensagem de erro amigável para a interface
        return "Não foi possível gerar uma sugestão no momento. Tente novamente.";
    }
};
