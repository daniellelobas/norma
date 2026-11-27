
export type CaixaRegistro = {
  status: 'aberto' | 'fechado'
  dataAbertura: string
  horaAbertura: string
  valorAbertura: number
  dataFechamento?: string
  horaFechamento?: string
  valorFechamento?: number | null
  fechamentoAutomatico?: boolean
  observacao?: string
}

const CHAVE_CAIXA = 'norma-caixa'

export function dataLocal(data = new Date()) {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')

  return `${ano}-${mes}-${dia}`
}

export function horaLocal(data = new Date()) {
  const hora = String(data.getHours()).padStart(2, '0')
  const minuto = String(data.getMinutes()).padStart(2, '0')

  return `${hora}:${minuto}`
}

export function formatarData(data?: string) {
  if (!data) return '-'

  const [ano, mes, dia] = data.split('-')

  return `${dia}/${mes}/${ano}`
}

export function lerCaixa(): CaixaRegistro | null {
  try {
    const dados = localStorage.getItem(CHAVE_CAIXA)

    if (!dados) return null

    return JSON.parse(dados) as CaixaRegistro
  } catch {
    return null
  }
}

export function salvarCaixa(caixa: CaixaRegistro) {
  localStorage.setItem(CHAVE_CAIXA, JSON.stringify(caixa))

  window.dispatchEvent(
    new Event('norma-caixa-atualizado')
  )
}

export function verificarRotinaCaixa(): {
  caixa: CaixaRegistro | null
  alerta: boolean
} {
  let caixa = lerCaixa()

  if (!caixa || caixa.status !== 'aberto') {
    return { caixa, alerta: false }
  }

  const agora = new Date()
  const hoje = dataLocal(agora)

  // Se o caixa foi aberto em um dia anterior,
  // realiza o fechamento automático.
  if (caixa.dataAbertura < hoje) {
    caixa = {
      ...caixa,
      status: 'fechado',
      dataFechamento: caixa.dataAbertura,
      horaFechamento: '23:59',
      valorFechamento: null,
      fechamentoAutomatico: true,
      observacao:
        'Fechamento automático à meia-noite. O valor físico do caixa não foi conferido.',
    }

    salvarCaixa(caixa)

    return { caixa, alerta: false }
  }

  // A partir das 20h, apresenta um alerta uma vez por dia.
  const chaveAlerta = `norma-alerta-caixa-${hoje}`

  if (
    agora.getHours() >= 20 &&
    localStorage.getItem(chaveAlerta) !== '1'
  ) {
    localStorage.setItem(chaveAlerta, '1')

    return { caixa, alerta: true }
  }

  return { caixa, alerta: false }
}
