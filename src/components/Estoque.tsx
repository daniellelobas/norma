
import { useEffect, useState } from 'react'

type ProdutoEstoque = {
  id: number
  codigo: string
  nome: string
  marca: string
  categoria?: string
  precoVenda: number
  quantidade: number
  estoqueMinimo?: number
}

type Lote = {
  id: number
  produtoId: number
  quantidadeInicial: number
  quantidadeDisponivel: number
  lote: string
  validade: string
}

export default function Estoque() {
  const [produtos, setProdutos] = useState<ProdutoEstoque[]>([])
  const [lotes, setLotes] = useState<Lote[]>([])
  const [busca, setBusca] = useState('')

  // Carrega e sincroniza os dados do estoque.
  useEffect(() => {
    function carregarDados() {
      try {
        const dadosProdutos = JSON.parse(
          localStorage.getItem('norma-produtos') || '[]',
        )

        const dadosLotes = JSON.parse(
          localStorage.getItem('norma-lotes') || '[]',
        )

        setProdutos(
          Array.isArray(dadosProdutos) ? dadosProdutos : [],
        )

        setLotes(
          Array.isArray(dadosLotes) ? dadosLotes : [],
        )
      } catch {
        setProdutos([])
        setLotes([])
      }
    }

    carregarDados()

    window.addEventListener(
      'norma-dados-atualizados',
      carregarDados,
    )

    window.addEventListener('storage', carregarDados)

    return () => {
      window.removeEventListener(
        'norma-dados-atualizados',
        carregarDados,
      )

      window.removeEventListener('storage', carregarDados)
    }
  }, [])

  // Exporta o inventário para CSV.
  function exportarEstoqueCSV() {
    if (produtos.length === 0) {
      alert('Não há produtos no estoque para exportar.')
      return
    }

    let csvContent =
      'data:text/csv;charset=utf-8,Codigo;Nome;Marca;Categoria;Preco Venda;Quantidade;Estoque Minimo\n'

    produtos.forEach((p) => {
      csvContent +=
        `${p.codigo};"${p.nome}";"${p.marca}";"${p.categoria || 'Geral'}";${p.precoVenda};${p.quantidade};${p.estoqueMinimo || 5}\n`
    })

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')

    link.setAttribute('href', encodedUri)
    link.setAttribute(
      'download',
      `inventario_estoque_norma_${new Date().toISOString().slice(0, 10)}.csv`,
    )

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Identifica produtos com estoque baixo.
  const produtosBaixos = produtos.filter(
    (p) =>
      Number(p.quantidade || 0) <= Number(p.estoqueMinimo || 5),
  )

  // Identifica produtos com exatamente uma unidade.
  const produtosUltimaUnidade = produtos.filter(
    (p) => Number(p.quantidade || 0) === 1,
  )

  // Identifica produtos sem nenhuma unidade.
  const produtosSemEstoque = produtos.filter(
    (p) => Number(p.quantidade || 0) <= 0,
  )

  // Filtra os produtos pela pesquisa.
  const produtosFiltrados = produtos.filter((p) =>
    p.nome.toLowerCase().includes(busca.toLowerCase().trim()),
  )

  return (
    <div
      style={{
        padding: '24px',
        backgroundColor: '#f8fafc',
        minHeight: '100vh',
        fontFamily: 'Segoe UI, sans-serif',
      }}
    >
      {/* Cabeçalho */}
      <div
        style={{
          backgroundColor: '#581c87',
          borderRadius: '12px',
          padding: '16px 24px',
          color: 'white',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: '18px',
              fontWeight: 'bold',
              margin: 0,
            }}
          >
            Controle de Estoque & Lotes
          </h1>

          <span style={{ fontSize: '12px', opacity: 0.8 }}>
            Monitore níveis críticos e validades
          </span>
        </div>

        <button
          type="button"
          onClick={exportarEstoqueCSV}
          style={{
            background: 'rgba(255,255,255,0.2)',
            border: '1px solid rgba(255,255,255,0.4)',
            color: 'white',
            padding: '8px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          📥 Exportar Inventário (CSV)
        </button>
      </div>

      {/* Resumos */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '20px',
          marginBottom: '24px',
        }}
      >
        {/* Alertas de estoque */}
        <div
          style={{
            background: 'white',
            borderRadius: '16px',
            padding: '20px',
            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
          }}
        >
          <h2
            style={{
              fontSize: '15px',
              fontWeight: 'bold',
              color: '#1e293b',
              marginBottom: '12px',
            }}
          >
            🚨 Alertas de Estoque ({produtosBaixos.length})
          </h2>

          {produtosBaixos.length === 0 ? (
            <p style={{ fontSize: '13px', color: '#10b981' }}>
              Tudo em ordem! Nenhum produto abaixo do mínimo.
            </p>
          ) : (
            produtosBaixos.map((p) => {
              const quantidade = Number(p.quantidade || 0)

              let mensagem = ''
              let cor = '#ef4444'

              if (quantidade <= 0) {
                mensagem = 'SEM ESTOQUE — venda bloqueada'
                cor = '#dc2626'
              } else if (quantidade === 1) {
                mensagem = 'ÚLTIMA UNIDADE — comprar mais'
                cor = '#d97706'
              } else {
                mensagem = `${quantidade} un. (Mín: ${p.estoqueMinimo || 5})`
                cor = '#ef4444'
              }

              return (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '8px 0',
                    borderBottom: '1px solid #f1f5f9',
                    fontSize: '13px',
                  }}
                >
                  <span
                    style={{
                      fontWeight: 600,
                      color: '#334155',
                    }}
                  >
                    {p.nome}
                  </span>

                  <span
                    style={{
                      color: cor,
                      fontWeight: 'bold',
                      textAlign: 'right',
                    }}
                  >
                    {mensagem}
                  </span>
                </div>
              )
            })
          )}
        </div>

        {/* Resumo geral */}
        <div
          style={{
            background: 'white',
            borderRadius: '16px',
            padding: '20px',
            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
          }}
        >
          <h2
            style={{
              fontSize: '15px',
              fontWeight: 'bold',
              color: '#1e293b',
              marginBottom: '12px',
            }}
          >
            📦 Resumo Geral do Estoque
          </h2>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '10px 0',
              borderBottom: '1px solid #f1f5f9',
              fontSize: '13px',
            }}
          >
            <span style={{ color: '#64748b' }}>
              Total de Produtos no Catálogo:
            </span>

            <strong style={{ color: '#0f172a' }}>
              {produtos.length}
            </strong>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '10px 0',
              borderBottom: '1px solid #f1f5f9',
              fontSize: '13px',
            }}
          >
            <span style={{ color: '#64748b' }}>
              Lotes Cadastrados:
            </span>

            <strong style={{ color: '#0f172a' }}>
              {lotes.length}
            </strong>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '10px 0',
              borderBottom: '1px solid #f1f5f9',
              fontSize: '13px',
            }}
          >
            <span style={{ color: '#64748b' }}>
              Produtos na última unidade:
            </span>

            <strong style={{ color: '#d97706' }}>
              {produtosUltimaUnidade.length}
            </strong>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '10px 0',
              fontSize: '13px',
            }}
          >
            <span style={{ color: '#64748b' }}>
              Produtos sem estoque:
            </span>

            <strong style={{ color: '#dc2626' }}>
              {produtosSemEstoque.length}
            </strong>
          </div>
        </div>
      </div>

      {/* Saldo Atual */}
      <div
        style={{
          background: 'white',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
        }}
      >
        <h2
          style={{
            fontSize: '16px',
            fontWeight: 'bold',
            color: '#1e293b',
            marginBottom: '16px',
          }}
        >
          Saldo Atual de Produtos
        </h2>

        <input
          type="text"
          placeholder="Filtrar produtos..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          style={{
            width: '300px',
            padding: '9px 12px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            fontSize: '13px',
            marginBottom: '16px',
          }}
        />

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
                borderBottom: '2px solid #f1f5f9',
                textAlign: 'left',
                color: '#475569',
              }}
            >
              <th style={{ padding: '10px' }}>Código</th>
              <th style={{ padding: '10px' }}>Produto</th>
              <th style={{ padding: '10px' }}>Quantidade Total</th>
              <th style={{ padding: '10px' }}>Estoque Mínimo</th>
              <th style={{ padding: '10px' }}>Status</th>
            </tr>
          </thead>

          <tbody>
            {produtosFiltrados.map((p) => {
              const minimo = Number(p.estoqueMinimo || 5)
              const atual = Number(p.quantidade || 0)
              const baixo = atual <= minimo

              let status = 'Normal'
              let corTexto = '#16a34a'
              let corFundo = '#dcfce7'

              if (atual <= 0) {
                status = 'Sem estoque'
                corTexto = '#dc2626'
                corFundo = '#fee2e2'
              } else if (atual === 1) {
                status = 'Última unidade — comprar'
                corTexto = '#b45309'
                corFundo = '#fef3c7'
              } else if (baixo) {
                status = 'Repor estoque'
                corTexto = '#dc2626'
                corFundo = '#fee2e2'
              }

              return (
                <tr
                  key={p.id}
                  style={{
                    borderBottom: '1px solid #f8fafc',
                    backgroundColor:
                      atual === 1
                        ? '#fffbeb'
                        : atual <= 0
                          ? '#fff7f7'
                          : 'white',
                  }}
                >
                  <td style={{ padding: '10px', color: '#64748b' }}>
                    {p.codigo}
                  </td>

                  <td
                    style={{
                      padding: '10px',
                      fontWeight: 600,
                      color: '#1e293b',
                    }}
                  >
                    {p.nome}
                  </td>

                  <td
                    style={{
                      padding: '10px',
                      fontWeight: 'bold',
                      color:
                        atual <= 0
                          ? '#dc2626'
                          : atual === 1
                            ? '#b45309'
                            : '#1e293b',
                    }}
                  >
                    {atual} un.
                  </td>

                  <td style={{ padding: '10px', color: '#64748b' }}>
                    {minimo} un.
                  </td>

                  <td style={{ padding: '10px' }}>
                    <span
                      style={{
                        backgroundColor: corFundo,
                        color: corTexto,
                        padding: '4px 8px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 600,
                      }}
                    >
                      {status}
                    </span>
                  </td>
                </tr>
              )
            })}

            {produtosFiltrados.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  style={{
                    padding: '20px',
                    textAlign: 'center',
                    color: '#94a3b8',
                  }}
                >
                  Nenhum produto encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
