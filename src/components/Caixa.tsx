
import { useEffect, useMemo, useState } from 'react'
import {
  type CaixaRegistro,
  salvarCaixa,
  dataLocal,
  horaLocal,
} from '../utils/caixa'

type FormaPagamento = 'Dinheiro' | 'Pix' | 'Cartão'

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
  formaPagamento?: FormaPagamento
  vendaId?: number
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

function lerLocalStorage<T>(chave: string, valorPadrao: T): T {
  try {
    const dados = localStorage.getItem(chave)
    return dados ? JSON.parse(dados) as T : valorPadrao
  } catch {
    return valorPadrao
  }
}

function formatarMoeda(valor: number) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

function formatarData(data: string) {
  if (!data) return ''
  return new Date(data).toLocaleString('pt-BR')
}

export default function Caixa() {
  const [caixaAberto, setCaixaAberto] = useState<CaixaAberto | null>(null)
  const [movimentacoes, setMovimentacoes] = useState<MovimentacaoCaixa[]>([])
  const [historico, setHistorico] = useState<CaixaFechado[]>([])
  const [valorInicial, setValorInicial] = useState('')
  const [valorMovimentacao, setValorMovimentacao] = useState('')
  const [descricao, setDescricao] = useState('')
  const [tipoMovimentacao, setTipoMovimentacao] = useState<'Entrada' | 'Retirada'>('Entrada')
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>('Dinheiro')
  const [mensagem, setMensagem] = useState('')

  function carregarDados() {
    setCaixaAberto(
      lerLocalStorage<CaixaAberto | null>(CHAVE_CAIXA_ABERTO, null)
    )

    setMovimentacoes(
      lerLocalStorage<MovimentacaoCaixa[]>(CHAVE_MOVIMENTACOES, [])
    )

    setHistorico(
      lerLocalStorage<CaixaFechado[]>(CHAVE_CAIXAS, [])
    )
  }

  // Mantém o status do caixa sincronizado com o dashboard.
  function sincronizarDashboard(
    caixa: CaixaAberto,
    fechado = false,
    valorFechamento: number | null = null
  ) {
    const dataAbertura = dataLocal(new Date(caixa.dataAbertura))
    const horaAbertura = horaLocal(new Date(caixa.dataAbertura))

    const registro: CaixaRegistro = {
      status: fechado ? 'fechado' : 'aberto',
      dataAbertura,
      horaAbertura,
      valorAbertura: caixa.valorInicial,
      ...(fechado && {
        dataFechamento: dataLocal(),
        horaFechamento: horaLocal(),
        valorFechamento,
        fechamentoAutomatico: false,
      }),
    }

    salvarCaixa(registro)
  }

  useEffect(() => {
    carregarDados()

    function atualizar() {
      carregarDados()
    }

    window.addEventListener('norma-dados-atualizados', atualizar)
    window.addEventListener('norma-caixa-atualizado', atualizar)
    window.addEventListener('storage', atualizar)

    return () => {
      window.removeEventListener('norma-dados-atualizados', atualizar)
      window.removeEventListener('norma-caixa-atualizado', atualizar)
      window.removeEventListener('storage', atualizar)
    }
  }, [])

  const movimentacoesDoCaixa = useMemo(() => {
    if (!caixaAberto) return []

    return movimentacoes
      .filter((mov) => Number(mov.caixaId) === Number(caixaAberto.id))
      .sort(
        (a, b) =>
          new Date(b.data).getTime() - new Date(a.data).getTime()
      )
  }, [caixaAberto, movimentacoes])

  const totalVendasDinheiro = movimentacoesDoCaixa
    .filter(
      (mov) =>
        mov.tipo === 'Venda' &&
        mov.formaPagamento === 'Dinheiro'
    )
    .reduce((total, mov) => total + Number(mov.valor || 0), 0)

  const totalEntradasDinheiro = movimentacoesDoCaixa
    .filter(
      (mov) =>
        mov.tipo === 'Entrada' &&
        (!mov.formaPagamento || mov.formaPagamento === 'Dinheiro')
    )
    .reduce((total, mov) => total + Number(mov.valor || 0), 0)

  const totalRetiradas = movimentacoesDoCaixa
    .filter((mov) => mov.tipo === 'Retirada')
    .reduce((total, mov) => total + Number(mov.valor || 0), 0)

  const totalPixCartao = movimentacoesDoCaixa
    .filter(
      (mov) =>
        (mov.tipo === 'Venda' || mov.tipo === 'Entrada') &&
        (mov.formaPagamento === 'Pix' ||
          mov.formaPagamento === 'Cartão')
    )
    .reduce((total, mov) => total + Number(mov.valor || 0), 0)

  const saldoAtual = caixaAberto
    ? Number(caixaAberto.valorInicial || 0) +
      totalVendasDinheiro +
      totalEntradasDinheiro -
      totalRetiradas
    : 0

  function salvarMovimentacoes(novas: MovimentacaoCaixa[]) {
    localStorage.setItem(
      CHAVE_MOVIMENTACOES,
      JSON.stringify(novas)
    )

    setMovimentacoes(novas)

    window.dispatchEvent(
      new Event('norma-dados-atualizados')
    )
  }

  function abrirCaixa() {
    const valor = Number(valorInicial.replace(',', '.'))

    if (!Number.isFinite(valor) || valor < 0) {
      setMensagem('Informe um valor inicial válido.')
      return
    }

    if (caixaAberto) {
      setMensagem('Já existe um caixa aberto.')
      return
    }

    const agora = new Date()

    const novoCaixa: CaixaAberto = {
      id: Date.now(),
      status: 'Aberto',
      dataAbertura: agora.toISOString(),
      valorInicial: valor,
    }

    const abertura: MovimentacaoCaixa = {
      id: Date.now() + 1,
      caixaId: novoCaixa.id,
      data: agora.toISOString(),
      tipo: 'Abertura',
      descricao: 'Saldo inicial do caixa',
      valor,
      formaPagamento: 'Dinheiro',
    }

    localStorage.setItem(
      CHAVE_CAIXA_ABERTO,
      JSON.stringify(novoCaixa)
    )

    const listaAtual = lerLocalStorage<MovimentacaoCaixa[]>(
      CHAVE_MOVIMENTACOES,
      []
    )

    salvarMovimentacoes([...listaAtual, abertura])

    setCaixaAberto(novoCaixa)
    setValorInicial('')
    setMensagem('Caixa aberto com sucesso!')

    // Atualiza o status compartilhado com o dashboard.
    sincronizarDashboard(novoCaixa)

    window.dispatchEvent(
      new Event('norma-dados-atualizados')
    )
  }

  function registrarMovimentacao() {
    if (!caixaAberto) {
      setMensagem('Abra o caixa antes de registrar movimentações.')
      return
    }

    const valor = Number(valorMovimentacao.replace(',', '.'))

    if (!Number.isFinite(valor) || valor <= 0) {
      setMensagem('Informe um valor maior que zero.')
      return
    }

    if (!descricao.trim()) {
      setMensagem('Informe uma descrição para a movimentação.')
      return
    }

    const novaMovimentacao: MovimentacaoCaixa = {
      id: Date.now(),
      caixaId: caixaAberto.id,
      data: new Date().toISOString(),
      tipo: tipoMovimentacao,
      descricao: descricao.trim(),
      valor,
      formaPagamento,
    }

    salvarMovimentacoes([
      ...movimentacoes,
      novaMovimentacao,
    ])

    setValorMovimentacao('')
    setDescricao('')
    setMensagem(`${tipoMovimentacao} registrada com sucesso!`)
  }

  function fecharCaixa() {
    if (!caixaAberto) return

    const confirmar = window.confirm(
      `Deseja realmente fechar o caixa?\nSaldo calculado: ${formatarMoeda(saldoAtual)}`
    )

    if (!confirmar) return

    const caixaFechado: CaixaFechado = {
      id: caixaAberto.id,
      status: 'Fechado',
      dataAbertura: caixaAberto.dataAbertura,
      dataFechamento: new Date().toISOString(),
      valorInicial: caixaAberto.valorInicial,
      totalEntradas:
        totalVendasDinheiro + totalEntradasDinheiro,
      totalRetiradas,
      saldoFinal: saldoAtual,
    }

    const caixasAnteriores = lerLocalStorage<CaixaFechado[]>(
      CHAVE_CAIXAS,
      []
    )

    localStorage.setItem(
      CHAVE_CAIXAS,
      JSON.stringify([
        caixaFechado,
        ...caixasAnteriores,
      ])
    )

    localStorage.setItem(CHAVE_CAIXA_ABERTO, 'null')

    // Atualiza o dashboard para mostrar caixa fechado.
    sincronizarDashboard(caixaAberto, true, saldoAtual)

    setCaixaAberto(null)
    setHistorico([caixaFechado, ...caixasAnteriores])
    setMensagem('Caixa fechado com sucesso!')

    window.dispatchEvent(
      new Event('norma-dados-atualizados')
    )
  }

  return (
    <div
      style={{
        padding: '32px',
        backgroundColor: '#f8fafc',
        minHeight: '100%',
        fontFamily: 'Segoe UI, sans-serif',
        color: '#1e293b',
      }}
    >
      <div
        style={{
          background: '#581c87',
          borderRadius: '18px',
          padding: '24px 28px',
          color: 'white',
          marginBottom: '24px',
        }}
      >
        <h1 style={{ fontSize: '24px', margin: 0 }}>
          Controle de Caixa
        </h1>

        <p
          style={{
            fontSize: '13px',
            opacity: 0.85,
            margin: '6px 0 0',
          }}
        >
          Abertura, fechamento e acompanhamento das movimentações
        </p>
      </div>

      {mensagem && (
        <div
          style={{
            background: '#f3e8ff',
            color: '#581c87',
            padding: '12px 16px',
            borderRadius: '10px',
            marginBottom: '20px',
            fontSize: '13px',
          }}
        >
          {mensagem}

          <button
            type="button"
            onClick={() => setMensagem('')}
            style={{
              float: 'right',
              border: 0,
              background: 'transparent',
              color: '#581c87',
              cursor: 'pointer',
              fontWeight: 'bold',
            }}
          >
            ✕
          </button>
        </div>
      )}

      {!caixaAberto ? (
        <div
          style={{
            background: 'white',
            padding: '28px',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            maxWidth: '520px',
          }}
        >
          <h2 style={{ fontSize: '18px', marginTop: 0 }}>
            Abrir novo caixa
          </h2>

          <p style={{ color: '#64748b', fontSize: '13px' }}>
            Informe quanto dinheiro estará disponível no início do expediente.
          </p>

          <label
            style={{
              display: 'block',
              fontSize: '13px',
              fontWeight: 600,
              marginBottom: '8px',
            }}
          >
            Valor inicial em dinheiro (R$)
          </label>

          <input
            type="number"
            min="0"
            step="0.01"
            value={valorInicial}
            onChange={(e) => setValorInicial(e.target.value)}
            placeholder="Ex.: 100,00"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '12px',
              border: '1px solid #cbd5e1',
              borderRadius: '9px',
              marginBottom: '16px',
              fontSize: '14px',
            }}
          />

          <button
            type="button"
            onClick={abrirCaixa}
            style={{
              width: '100%',
              padding: '13px',
              background: '#581c87',
              color: 'white',
              border: 0,
              borderRadius: '9px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Abrir caixa
          </button>
        </div>
      ) : (
        <>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '20px',
            }}
          >
            <div>
              <span
                style={{
                  color: '#15803d',
                  fontSize: '12px',
                  fontWeight: 700,
                }}
              >
                ● CAIXA ABERTO
              </span>

              <p
                style={{
                  color: '#64748b',
                  fontSize: '12px',
                  margin: '5px 0 0',
                }}
              >
                Aberto em {formatarData(caixaAberto.dataAbertura)}
              </p>
            </div>

            <button
              type="button"
              onClick={fecharCaixa}
              style={{
                background: '#dc2626',
                color: 'white',
                border: 0,
                borderRadius: '9px',
                padding: '12px 18px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Fechar caixa
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '16px',
              marginBottom: '24px',
            }}
          >
            {[
              {
                titulo: 'Saldo inicial',
                valor: caixaAberto.valorInicial,
                cor: '#64748b',
              },
              {
                titulo: 'Vendas em dinheiro',
                valor: totalVendasDinheiro,
                cor: '#15803d',
              },
              {
                titulo: 'Entradas em dinheiro',
                valor: totalEntradasDinheiro,
                cor: '#15803d',
              },
              {
                titulo: 'Retiradas',
                valor: totalRetiradas,
                cor: '#dc2626',
              },
              {
                titulo: 'Saldo atual em dinheiro',
                valor: saldoAtual,
                cor: '#581c87',
              },
            ].map((item) => (
              <div
                key={item.titulo}
                style={{
                  background: 'white',
                  padding: '18px',
                  borderRadius: '14px',
                  border: '1px solid #e2e8f0',
                }}
              >
                <span
                  style={{
                    color: '#64748b',
                    fontSize: '12px',
                  }}
                >
                  {item.titulo}
                </span>

                <p
                  style={{
                    color: item.cor,
                    fontSize: '20px',
                    fontWeight: 700,
                    margin: '8px 0 0',
                  }}
                >
                  {formatarMoeda(item.valor)}
                </p>
              </div>
            ))}
          </div>

          <div
            style={{
              background: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '16px',
              padding: '24px',
              marginBottom: '24px',
            }}
          >
            <h2 style={{ fontSize: '17px', marginTop: 0 }}>
              Registrar movimentação
            </h2>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                gap: '14px',
              }}
            >
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: 600,
                    marginBottom: '6px',
                  }}
                >
                  Tipo
                </label>

                <select
                  value={tipoMovimentacao}
                  onChange={(e) =>
                    setTipoMovimentacao(
                      e.target.value as 'Entrada' | 'Retirada'
                    )
                  }
                  style={{
                    width: '100%',
                    padding: '11px',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                  }}
                >
                  <option value="Entrada">Entrada</option>
                  <option value="Retirada">Retirada</option>
                </select>
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: 600,
                    marginBottom: '6px',
                  }}
                >
                  Forma de pagamento
                </label>

                <select
                  value={formaPagamento}
                  onChange={(e) =>
                    setFormaPagamento(
                      e.target.value as FormaPagamento
                    )
                  }
                  style={{
                    width: '100%',
                    padding: '11px',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                  }}
                >
                  <option value="Dinheiro">Dinheiro</option>
                  <option value="Pix">Pix</option>
                  <option value="Cartão">Cartão</option>
                </select>
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: 600,
                    marginBottom: '6px',
                  }}
                >
                  Valor (R$)
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={valorMovimentacao}
                  onChange={(e) =>
                    setValorMovimentacao(e.target.value)
                  }
                  placeholder="0,00"
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '11px',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: 600,
                    marginBottom: '6px',
                  }}
                >
                  Descrição
                </label>

                <input
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Ex.: Troco, reforço..."
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '11px',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                  }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={registrarMovimentacao}
              style={{
                marginTop: '16px',
                background: '#581c87',
                color: 'white',
                border: 0,
                borderRadius: '8px',
                padding: '12px 20px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Registrar movimentação
            </button>
          </div>

          <div
            style={{
              background: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '16px',
              padding: '24px',
              marginBottom: '24px',
            }}
          >
            <h2 style={{ fontSize: '17px', marginTop: 0 }}>
              Movimentações do caixa
            </h2>

            {movimentacoesDoCaixa.length === 0 ? (
              <p style={{ color: '#94a3b8', fontSize: '13px' }}>
                Nenhuma movimentação registrada neste caixa.
              </p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: '13px',
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        textAlign: 'left',
                        color: '#64748b',
                        borderBottom: '1px solid #e2e8f0',
                      }}
                    >
                      <th style={{ padding: '10px 8px' }}>Data</th>
                      <th style={{ padding: '10px 8px' }}>Tipo</th>
                      <th style={{ padding: '10px 8px' }}>Descrição</th>
                      <th style={{ padding: '10px 8px' }}>Pagamento</th>
                      <th
                        style={{
                          padding: '10px 8px',
                          textAlign: 'right',
                        }}
                      >
                        Valor
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {movimentacoesDoCaixa.map((mov) => (
                      <tr
                        key={mov.id}
                        style={{
                          borderBottom: '1px solid #f1f5f9',
                        }}
                      >
                        <td
                          style={{
                            padding: '11px 8px',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {formatarData(mov.data)}
                        </td>

                        <td style={{ padding: '11px 8px' }}>
                          {mov.tipo}
                        </td>

                        <td style={{ padding: '11px 8px' }}>
                          {mov.descricao}
                        </td>

                        <td style={{ padding: '11px 8px' }}>
                          {mov.formaPagamento || '—'}
                        </td>

                        <td
                          style={{
                            padding: '11px 8px',
                            textAlign: 'right',
                            fontWeight: 700,
                            color:
                              mov.tipo === 'Retirada'
                                ? '#dc2626'
                                : '#15803d',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {formatarMoeda(mov.valor)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <p
              style={{
                color: '#64748b',
                fontSize: '12px',
                marginBottom: 0,
              }}
            >
              Vendas em Pix e cartão registradas: {formatarMoeda(totalPixCartao)}.
              Elas aparecem no histórico, mas não aumentam o dinheiro físico disponível.
            </p>
          </div>
        </>
      )}

      <div
        style={{
          background: 'white',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          padding: '24px',
        }}
      >
        <h2 style={{ fontSize: '17px', marginTop: 0 }}>
          Últimos caixas fechados
        </h2>

        {historico.length === 0 ? (
          <p style={{ color: '#94a3b8', fontSize: '13px' }}>
            Ainda não há caixas fechados.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '13px',
              }}
            >
              <thead>
                <tr
                  style={{
                    textAlign: 'left',
                    color: '#64748b',
                    borderBottom: '1px solid #e2e8f0',
                  }}
                >
                  <th style={{ padding: '10px 8px' }}>Abertura</th>
                  <th style={{ padding: '10px 8px' }}>Fechamento</th>
                  <th
                    style={{
                      padding: '10px 8px',
                      textAlign: 'right',
                    }}
                  >
                    Saldo inicial
                  </th>
                  <th
                    style={{
                      padding: '10px 8px',
                      textAlign: 'right',
                    }}
                  >
                    Entradas
                  </th>
                  <th
                    style={{
                      padding: '10px 8px',
                      textAlign: 'right',
                    }}
                  >
                    Retiradas
                  </th>
                  <th
                    style={{
                      padding: '10px 8px',
                      textAlign: 'right',
                    }}
                  >
                    Saldo final
                  </th>
                </tr>
              </thead>

              <tbody>
                {historico.map((caixa) => (
                  <tr
                    key={caixa.id}
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                    }}
                  >
                    <td style={{ padding: '11px 8px' }}>
                      {formatarData(caixa.dataAbertura)}
                    </td>

                    <td style={{ padding: '11px 8px' }}>
                      {formatarData(caixa.dataFechamento)}
                    </td>

                    <td
                      style={{
                        padding: '11px 8px',
                        textAlign: 'right',
                      }}
                    >
                      {formatarMoeda(caixa.valorInicial)}
                    </td>

                    <td
                      style={{
                        padding: '11px 8px',
                        textAlign: 'right',
                      }}
                    >
                      {formatarMoeda(caixa.totalEntradas)}
                    </td>

                    <td
                      style={{
                        padding: '11px 8px',
                        textAlign: 'right',
                      }}
                    >
                      {formatarMoeda(caixa.totalRetiradas)}
                    </td>

                    <td
                      style={{
                        padding: '11px 8px',
                        textAlign: 'right',
                        fontWeight: 700,
                      }}
                    >
                      {formatarMoeda(caixa.saldoFinal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
