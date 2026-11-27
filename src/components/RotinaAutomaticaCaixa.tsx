
import { useEffect } from 'react'
import {
  verificarRotinaCaixa,
  dataLocal,
  horaLocal,
  salvarCaixa,
} from '../utils/caixa'

type CaixaAberto = {
  id: number
  status: 'Aberto'
  dataAbertura: string
  valorInicial: number
}

type MovimentacaoCaixa = {
  id: number
  caixaId: number
  data: string
  tipo: 'Abertura' | 'Venda' | 'Entrada' | 'Retirada'
  descricao: string
  valor: number
  formaPagamento?: 'Dinheiro' | 'Pix' | 'Cartão'
}

type CaixaFechado = {
  id: number
  status: 'Fechado'
  dataAbertura: string
  dataFechamento: string
  valorInicial: number
  totalEntradas: number
  totalRetiradas: number
  saldoFinal: number
}

const CHAVE_CAIXA_ABERTO = 'norma-caixa-aberto'
const CHAVE_MOVIMENTACOES = 'norma-caixa-movimentacoes'
const CHAVE_CAIXAS = 'norma-caixas'

function lerLocalStorage<T>(chave: string, padrao: T): T {
  try {
    const dados = localStorage.getItem(chave)
    return dados ? JSON.parse(dados) as T : padrao
  } catch {
    return padrao
  }
}

export default function RotinaAutomaticaCaixa() {
  useEffect(() => {
    function verificar() {
      // Primeiro verifica o status compartilhado com o dashboard
      const resultado = verificarRotinaCaixa()

      // Verifica também o caixa utilizado pela tela Caixa
      const caixaAberto = lerLocalStorage<CaixaAberto | null>(
        CHAVE_CAIXA_ABERTO,
        null
      )

      if (caixaAberto) {
        const hoje = dataLocal()
        const dataAbertura = dataLocal(
          new Date(caixaAberto.dataAbertura)
        )

        // Se o caixa foi aberto em um dia anterior,
        // realiza o fechamento automático.
        if (dataAbertura < hoje) {
          const movimentacoes = lerLocalStorage<MovimentacaoCaixa[]>(
            CHAVE_MOVIMENTACOES,
            []
          )

          const movimentacoesDoCaixa = movimentacoes.filter(
            (mov) => Number(mov.caixaId) === Number(caixaAberto.id)
          )

          const totalVendasDinheiro = movimentacoesDoCaixa
            .filter(
              (mov) =>
                mov.tipo === 'Venda' &&
                mov.formaPagamento === 'Dinheiro'
            )
            .reduce(
              (total, mov) => total + Number(mov.valor || 0),
              0
            )

          const totalEntradasDinheiro = movimentacoesDoCaixa
            .filter(
              (mov) =>
                mov.tipo === 'Entrada' &&
                (!mov.formaPagamento ||
                  mov.formaPagamento === 'Dinheiro')
            )
            .reduce(
              (total, mov) => total + Number(mov.valor || 0),
              0
            )

          const totalRetiradas = movimentacoesDoCaixa
            .filter((mov) => mov.tipo === 'Retirada')
            .reduce(
              (total, mov) => total + Number(mov.valor || 0),
              0
            )

          const saldoFinal =
            Number(caixaAberto.valorInicial || 0) +
            totalVendasDinheiro +
            totalEntradasDinheiro -
            totalRetiradas

          const caixaFechado: CaixaFechado = {
            id: caixaAberto.id,
            status: 'Fechado',
            dataAbertura: caixaAberto.dataAbertura,
            dataFechamento: new Date(
              `${dataAbertura}T23:59:00`
            ).toISOString(),
            valorInicial: caixaAberto.valorInicial,
            totalEntradas:
              totalVendasDinheiro + totalEntradasDinheiro,
            totalRetiradas,
            saldoFinal,
          }

          // Salva o fechamento no histórico
          const historico = lerLocalStorage<CaixaFechado[]>(
            CHAVE_CAIXAS,
            []
          )

          localStorage.setItem(
            CHAVE_CAIXAS,
            JSON.stringify([
              caixaFechado,
              ...historico.filter(
                (item) => Number(item.id) !== Number(caixaFechado.id)
              ),
            ])
          )

          // Remove o caixa da lista de caixas abertos
          localStorage.setItem(CHAVE_CAIXA_ABERTO, 'null')

          // Atualiza o registro compartilhado com o dashboard
          salvarCaixa({
            status: 'fechado',
            dataAbertura,
            horaAbertura: horaLocal(
              new Date(caixaAberto.dataAbertura)
            ),
            valorAbertura: caixaAberto.valorInicial,
            dataFechamento: dataAbertura,
            horaFechamento: '23:59',
            valorFechamento: null,
            fechamentoAutomatico: true,
            observacao:
              'Fechamento automático à meia-noite. O valor físico do caixa não foi conferido.',
          })

          // Atualiza as telas que acompanham o caixa
          window.dispatchEvent(
            new Event('norma-dados-atualizados')
          )
        }
      }

      // Exibe o alerta das 20h, quando necessário
      if (resultado.alerta) {
        window.alert(
          'ATENÇÃO!\n\n' +
          'O caixa ainda está aberto.\n\n' +
          'Lembre-se de realizar o fechamento antes do fim do dia. ' +
          'Se permanecer aberto, será fechado automaticamente à meia-noite.'
        )
      }
    }

    verificar()

    // Verifica a cada 30 segundos
    const intervalo = window.setInterval(verificar, 30000)

    // Verifica novamente quando a pessoa retorna à aplicação
    window.addEventListener('focus', verificar)

    return () => {
      window.clearInterval(intervalo)
      window.removeEventListener('focus', verificar)
    }
  }, [])

  return null
}
