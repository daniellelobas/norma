
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

type Produto = {
  id: number
  codigo: string
  nome: string
  marca: string
  categoria: string
  precoCusto: number
  precoVenda: number
  quantidade: number
  estoqueMinimo: number
}

type LoteEstoque = {
  id: number
  produtoId: number
  compraId: number
  quantidadeInicial: number
  quantidadeDisponivel: number
  precoCusto: number
  lote: string
  validade: string
  dataEntrada: string
  fornecedorNome: string
}

type MovimentacaoEstoque = {
  id: number
  tipo: 'Entrada' | 'Saída'
  produtoId: number
  produtoNome: string
  quantidade: number
  loteId: number | null
  lote: string
  data: string
  origemId: number
  origem: string
  pessoaNome: string
}

type OrigemEntrada =
  | 'Compra sem nota fiscal'
  | 'Brinde recebido'
  | 'Estoque inicial'
  | 'Outra entrada'

const CHAVE_PRODUTOS = 'norma-produtos'
const CHAVE_LOTES = 'norma-lotes'
const CHAVE_MOVIMENTACOES = 'norma-movimentacoes'

// ESTILOS DOS CAMPOS DO FORMULÁRIO
const labelStyle = {
  display: 'block',
  fontSize: '12px',
  fontWeight: 600,
  color: '#475569',
  marginBottom: '6px'
} as const

const inputStyle = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #cbd5e1',
  borderRadius: '8px',
  fontSize: '13px',
  color: '#334155',
  backgroundColor: '#ffffff',
  boxSizing: 'border-box' as const,
  outline: 'none'
}

const formularioInicial = {
  codigo: '',
  nome: '',
  marca: '',
  categoria: 'Maquiagem',
  precoCusto: '',
  precoVenda: '',
  quantidade: '0',
  estoqueMinimo: '5',
  origem: 'Compra sem nota fiscal' as OrigemEntrada,
  lote: '',
  validade: ''
}

function lerDados<T>(chave: string, padrao: T): T {
  try {
    const dados = localStorage.getItem(chave)

    if (!dados) return padrao

    const resultado: unknown = JSON.parse(dados)

    return Array.isArray(resultado) ? resultado as T : padrao
  } catch {
    return padrao
  }
}

function lerProdutos(): Produto[] {
  return lerDados<Produto[]>(CHAVE_PRODUTOS, [])
}

function formatarMoeda(valor: number) {
  return (Number(valor) || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  })
}

export default function Produtos() {
  const [produtos, setProdutos] = useState<Produto[]>(lerProdutos)
  const [formulario, setFormulario] = useState(formularioInicial)
  const [produtoEditando, setProdutoEditando] = useState<number | null>(null)
  const [busca, setBusca] = useState('')
  const [mensagem, setMensagem] = useState('')

  // A tela abre mostrando todos os produtos.
  const [abaAtiva, setAbaAtiva] = useState<'formulario' | 'listagem'>('listagem')

  useEffect(() => {
    function sincronizarProdutos() {
      setProdutos(lerProdutos())
    }

    window.addEventListener('norma-dados-atualizados', sincronizarProdutos)
    window.addEventListener('storage', sincronizarProdutos)

    return () => {
      window.removeEventListener('norma-dados-atualizados', sincronizarProdutos)
      window.removeEventListener('storage', sincronizarProdutos)
    }
  }, [])

  function atualizarCampo(
    campo: keyof typeof formularioInicial,
    valor: string
  ) {
    setFormulario((anterior) => ({
      ...anterior,
      [campo]: valor
    }))
  }

  function abrirNovoProduto() {
    setProdutoEditando(null)
    setFormulario(formularioInicial)
    setMensagem('')
    setAbaAtiva('formulario')
  }

  function handleSalvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    setMensagem('')

    if (!formulario.nome.trim()) {
      setMensagem('Informe o nome do produto.')
      return
    }

    if (!formulario.precoVenda.trim()) {
      setMensagem('Informe o preço de venda.')
      return
    }

    const codigo = formulario.codigo.trim() ||
      `PROD-${Date.now().toString().slice(-6)}`

    const precoCusto = Number(formulario.precoCusto) || 0
    const precoVenda = Number(formulario.precoVenda)
    const estoqueMinimo = Number(formulario.estoqueMinimo) || 5

    if (!Number.isFinite(precoVenda) || precoVenda < 0) {
      setMensagem('Informe um preço de venda válido.')
      return
    }

    if (!Number.isFinite(precoCusto) || precoCusto < 0) {
      setMensagem('Informe um preço de custo válido.')
      return
    }

    const produtosAtuais = lerProdutos()

    const codigoDuplicado = produtosAtuais.some(
      (p) =>
        p.codigo.toLowerCase() === codigo.toLowerCase() &&
        p.id !== produtoEditando
    )

    if (codigoDuplicado) {
      setMensagem('Já existe um produto cadastrado com esse código.')
      return
    }

    const produtoExistente = produtosAtuais.find(
      (p) => p.id === produtoEditando
    )

    // EDIÇÃO: não altera a quantidade existente no estoque.
    if (produtoEditando !== null) {
      if (!produtoExistente) {
        setMensagem('Não foi possível localizar o produto para edição.')
        return
      }

      const produtoAtualizado: Produto = {
        ...produtoExistente,
        codigo,
        nome: formulario.nome.trim(),
        marca: formulario.marca.trim() || 'Norma Cosméticos',
        categoria: formulario.categoria,
        precoCusto,
        precoVenda,
        estoqueMinimo
      }

      const produtosAtualizados = produtosAtuais.map((p) =>
        p.id === produtoEditando ? produtoAtualizado : p
      )

      localStorage.setItem(
        CHAVE_PRODUTOS,
        JSON.stringify(produtosAtualizados)
      )

      setProdutos(produtosAtualizados)
      setProdutoEditando(null)
      setFormulario(formularioInicial)
      setMensagem('Produto atualizado com sucesso!')
      setAbaAtiva('listagem')

      window.dispatchEvent(new Event('norma-dados-atualizados'))
      return
    }

    // NOVO PRODUTO: quantidade informada representa entrada no estoque.
    const quantidade = Number(formulario.quantidade)

    if (!Number.isFinite(quantidade) || quantidade < 0) {
      setMensagem('Informe uma quantidade válida.')
      return
    }

    if (!Number.isInteger(quantidade)) {
      setMensagem('A quantidade deve ser um número inteiro.')
      return
    }

    if (quantidade > 0 && !formulario.origem) {
      setMensagem('Selecione a origem da entrada.')
      return
    }

    const novoId = Date.now()

    const novoProduto: Produto = {
      id: novoId,
      codigo,
      nome: formulario.nome.trim(),
      marca: formulario.marca.trim() || 'Norma Cosméticos',
      categoria: formulario.categoria,
      precoCusto,
      precoVenda,
      quantidade,
      estoqueMinimo
    }

    const produtosAtualizados = [...produtosAtuais, novoProduto]

    // Lê os lotes e movimentações existentes para preservar os registros.
    const lotesAtuais = lerDados<LoteEstoque[]>(CHAVE_LOTES, [])
    const movimentacoesAtuais = lerDados<MovimentacaoEstoque[]>(
      CHAVE_MOVIMENTACOES,
      []
    )

    let novosLotes = [...lotesAtuais]
    let novasMovimentacoes = [...movimentacoesAtuais]

    // Só registra entrada quando existe quantidade inicial maior que zero.
    if (quantidade > 0) {
      const dataEntrada = new Date().toISOString()
      const loteId = Date.now() + Math.floor(Math.random() * 1000000)

      const numeroLote = formulario.lote.trim() ||
        `ENTRADA-${novoId}`

      const novoLote: LoteEstoque = {
        id: loteId,
        produtoId: novoId,
        compraId: 0,
        quantidadeInicial: quantidade,
        quantidadeDisponivel: quantidade,
        precoCusto,
        lote: numeroLote,
        validade: formulario.validade,
        dataEntrada,
        fornecedorNome: formulario.origem
      }

      const novaMovimentacao: MovimentacaoEstoque = {
        id: Date.now() + Math.floor(Math.random() * 1000000),
        tipo: 'Entrada',
        produtoId: novoId,
        produtoNome: novoProduto.nome,
        quantidade,
        loteId,
        lote: numeroLote,
        data: dataEntrada,
        origemId: novoId,
        origem: formulario.origem,
        pessoaNome: formulario.origem
      }

      novosLotes = [...lotesAtuais, novoLote]
      novasMovimentacoes = [...movimentacoesAtuais, novaMovimentacao]
    }

    // Salva os registros.
    localStorage.setItem(
      CHAVE_PRODUTOS,
      JSON.stringify(produtosAtualizados)
    )

    if (quantidade > 0) {
      localStorage.setItem(CHAVE_LOTES, JSON.stringify(novosLotes))

      localStorage.setItem(
        CHAVE_MOVIMENTACOES,
        JSON.stringify(novasMovimentacoes)
      )
    }

    setProdutos(produtosAtualizados)
    setFormulario(formularioInicial)
    setMensagem(
      quantidade > 0
        ? 'Produto cadastrado e entrada registrada no estoque com sucesso!'
        : 'Produto cadastrado com sucesso! Você poderá dar entrada no estoque depois.'
    )

    setAbaAtiva('listagem')

    window.dispatchEvent(new Event('norma-dados-atualizados'))
  }

  function handleEditar(produto: Produto) {
    setProdutoEditando(produto.id)

    setFormulario({
      codigo: produto.codigo,
      nome: produto.nome,
      marca: produto.marca,
      categoria: produto.categoria || 'Maquiagem',
      precoCusto: String(produto.precoCusto),
      precoVenda: String(produto.precoVenda),
      quantidade: '0',
      estoqueMinimo: String(produto.estoqueMinimo || 5),
      origem: 'Compra sem nota fiscal',
      lote: '',
      validade: ''
    })

    setMensagem('')
    setAbaAtiva('formulario')
  }

  function handleExcluir(id: number) {
    const produto = produtos.find((p) => p.id === id)

    if (!produto) return

    const confirmar = window.confirm(
      `Deseja realmente excluir o produto "${produto.nome}"?\n\n` +
      'Essa ação removerá o produto do cadastro, mas não apagará o histórico de movimentações.'
    )

    if (!confirmar) return

    const produtosAtuais = lerProdutos()
    const produtosAtualizados = produtosAtuais.filter((p) => p.id !== id)

    localStorage.setItem(
      CHAVE_PRODUTOS,
      JSON.stringify(produtosAtualizados)
    )

    setProdutos(produtosAtualizados)
    setMensagem('Produto excluído do cadastro.')

    window.dispatchEvent(new Event('norma-dados-atualizados'))
  }

  function cancelarEdicao() {
    setProdutoEditando(null)
    setFormulario(formularioInicial)
    setMensagem('')
    setAbaAtiva('listagem')
  }

  const produtosFiltrados = produtos.filter((p) => {
    const termo = busca.toLowerCase().trim()

    return (
      (p.nome || '').toLowerCase().includes(termo) ||
      (p.codigo || '').toLowerCase().includes(termo) ||
      (p.marca || '').toLowerCase().includes(termo) ||
      (p.categoria || '').toLowerCase().includes(termo)
    )
  })

  const totalUnidades = produtos.reduce(
    (total, p) => total + (Number(p.quantidade) || 0),
    0
  )

  const produtosComEstoqueBaixo = produtos.filter(
    (p) => p.quantidade <= p.estoqueMinimo
  ).length

  return (
    <div
      style={{
        padding: '24px',
        backgroundColor: '#f8fafc',
        minHeight: '100vh',
        fontFamily: 'Segoe UI, sans-serif'
      }}
    >
      {/* CABEÇALHO */}
      <div
        style={{
          backgroundColor: '#581c87',
          borderRadius: '12px',
          padding: '18px 24px',
          color: 'white',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          marginBottom: '24px',
          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
        }}
      >
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 'bold', margin: 0 }}>
            Cadastro de Produtos
          </h1>

          <span style={{ fontSize: '12px', opacity: 0.85 }}>
            Catálogo, cadastro e controle de mercadorias
          </span>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {abaAtiva === 'formulario' && (
            <button
              type="button"
              onClick={cancelarEdicao}
              style={{
                background: 'rgba(255,255,255,0.15)',
                border: '1px solid rgba(255,255,255,0.3)',
                color: 'white',
                padding: '9px 16px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Voltar à listagem
            </button>
          )}

          {abaAtiva === 'listagem' && (
            <button
              type="button"
              onClick={abrirNovoProduto}
              style={{
                background: 'white',
                border: 'none',
                color: '#581c87',
                padding: '10px 18px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              + Novo Produto
            </button>
          )}
        </div>
      </div>

      {/* RESUMO DO CADASTRO */}
      {abaAtiva === 'listagem' && (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '16px',
              marginBottom: '24px'
            }}
          >
            <div style={{
              background: 'white',
              padding: '18px',
              borderRadius: '12px',
              boxShadow: '0 2px 6px rgba(0,0,0,0.04)'
            }}>
              <span style={{ color: '#64748b', fontSize: '12px' }}>
                Produtos cadastrados
              </span>
              <h2 style={{ color: '#581c87', fontSize: '25px', margin: '8px 0 0' }}>
                {produtos.length}
              </h2>
            </div>

            <div style={{
              background: 'white',
              padding: '18px',
              borderRadius: '12px',
              boxShadow: '0 2px 6px rgba(0,0,0,0.04)'
            }}>
              <span style={{ color: '#64748b', fontSize: '12px' }}>
                Unidades em estoque
              </span>
              <h2 style={{ color: '#16a34a', fontSize: '25px', margin: '8px 0 0' }}>
                {totalUnidades}
              </h2>
            </div>

            <div style={{
              background: 'white',
              padding: '18px',
              borderRadius: '12px',
              boxShadow: '0 2px 6px rgba(0,0,0,0.04)'
            }}>
              <span style={{ color: '#64748b', fontSize: '12px' }}>
                Produtos com estoque baixo
              </span>
              <h2 style={{ color: '#dc2626', fontSize: '25px', margin: '8px 0 0' }}>
                {produtosComEstoqueBaixo}
              </h2>
            </div>
          </div>

          {/* LISTAGEM */}
          <div
            style={{
              background: 'white',
              borderRadius: '16px',
              padding: '24px',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '14px',
                marginBottom: '20px'
              }}
            >
              <div>
                <h2 style={{
                  fontSize: '17px',
                  fontWeight: 'bold',
                  color: '#1e293b',
                  margin: 0
                }}>
                  Todos os produtos
                </h2>

                <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                  {produtosFiltrados.length} produto(s) encontrado(s)
                </span>
              </div>

              <input
                type="text"
                placeholder="Buscar por nome, código, marca ou categoria..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                style={{
                  width: '100%',
                  maxWidth: '380px',
                  padding: '10px 14px',
                  borderRadius: '9px',
                  border: '1px solid #cbd5e1',
                  fontSize: '13px',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            {produtosFiltrados.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '45px 20px',
                color: '#94a3b8'
              }}>
                <p style={{ fontSize: '15px', fontWeight: 600 }}>
                  {produtos.length === 0
                    ? 'Nenhum produto cadastrado.'
                    : 'Nenhum produto encontrado.'}
                </p>

                <p style={{ fontSize: '13px' }}>
                  {produtos.length === 0
                    ? 'Clique em Novo Produto para começar seu catálogo.'
                    : 'Tente pesquisar usando outro nome ou código.'}
                </p>

                {produtos.length === 0 && (
                  <button
                    type="button"
                    onClick={abrirNovoProduto}
                    style={{
                      background: '#581c87',
                      color: 'white',
                      border: 0,
                      borderRadius: '8px',
                      padding: '11px 18px',
                      cursor: 'pointer',
                      fontWeight: 600
                    }}
                  >
                    + Cadastrar primeiro produto
                  </button>
                )}
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '13px'
                }}>
                  <thead>
                    <tr style={{
                      borderBottom: '2px solid #f1f5f9',
                      textAlign: 'left',
                      color: '#475569'
                    }}>
                      <th style={{ padding: '12px' }}>Código</th>
                      <th style={{ padding: '12px' }}>Produto</th>
                      <th style={{ padding: '12px' }}>Categoria</th>
                      <th style={{ padding: '12px' }}>Custo</th>
                      <th style={{ padding: '12px' }}>Preço de venda</th>
                      <th style={{ padding: '12px' }}>Estoque</th>
                      <th style={{ padding: '12px', textAlign: 'right' }}>Ações</th>
                    </tr>
                  </thead>

                  <tbody>
                    {produtosFiltrados.map((p) => {
                      const estoqueBaixo = p.quantidade <= p.estoqueMinimo

                      return (
                        <tr
                          key={p.id}
                          style={{ borderBottom: '1px solid #f1f5f9' }}
                        >
                          <td style={{ padding: '12px', color: '#64748b' }}>
                            {p.codigo}
                          </td>

                          <td style={{
                            padding: '12px',
                            fontWeight: 600,
                            color: '#1e293b'
                          }}>
                            {p.nome}
                            <br />
                            <span style={{
                              fontSize: '11px',
                              color: '#94a3b8',
                              fontWeight: 400
                            }}>
                              {p.marca}
                            </span>
                          </td>

                          <td style={{ padding: '12px', color: '#64748b' }}>
                            {p.categoria}
                          </td>

                          <td style={{ padding: '12px', color: '#64748b' }}>
                            {formatarMoeda(p.precoCusto)}
                          </td>

                          <td style={{
                            padding: '12px',
                            fontWeight: 'bold',
                            color: '#6d28d9'
                          }}>
                            {formatarMoeda(p.precoVenda)}
                          </td>

                          <td style={{
                            padding: '12px',
                            color: estoqueBaixo ? '#dc2626' : '#16a34a',
                            fontWeight: 600
                          }}>
                            {p.quantidade} un.
                            {estoqueBaixo && (
                              <div style={{
                                fontSize: '10px',
                                fontWeight: 400
                              }}>
                                Estoque baixo
                              </div>
                            )}
                          </td>

                          <td style={{
                            padding: '12px',
                            textAlign: 'right',
                            whiteSpace: 'nowrap'
                          }}>
                            <button
                              type="button"
                              onClick={() => handleEditar(p)}
                              style={{
                                background: '#f3e8ff',
                                color: '#6d28d9',
                                border: 'none',
                                padding: '7px 11px',
                                borderRadius: '6px',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                marginRight: '6px'
                              }}
                            >
                              Editar
                            </button>

                            <button
                              type="button"
                              onClick={() => handleExcluir(p.id)}
                              style={{
                                background: '#fee2e2',
                                color: '#dc2626',
                                border: 'none',
                                padding: '7px 11px',
                                borderRadius: '6px',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                            >
                              Excluir
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* FORMULÁRIO */}
      {abaAtiva === 'formulario' && (
        <form
          onSubmit={handleSalvar}
          style={{
            background: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
            maxWidth: '900px',
            margin: '0 auto'
          }}
        >
          <h2 style={{
            fontSize: '17px',
            fontWeight: 'bold',
            color: '#581c87',
            marginTop: 0,
            marginBottom: '6px'
          }}>
            {produtoEditando !== null
              ? 'Editar informações do produto'
              : 'Cadastrar novo produto'}
          </h2>

          <p style={{
            fontSize: '12px',
            color: '#64748b',
            marginBottom: '22px'
          }}>
            {produtoEditando !== null
              ? 'Altere os dados cadastrais. A quantidade atual do estoque será preservada.'
              : 'Cadastre um produto comprado, recebido de brinde ou adquirido sem nota fiscal.'}
          </p>

          <h3 style={{
            fontSize: '14px',
            color: '#334155',
            borderBottom: '1px solid #f1f5f9',
            paddingBottom: '10px'
          }}>
            Dados do produto
          </h3>

          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 2fr',
            gap: '16px',
            marginBottom: '16px'
          }}>
            <div>
              <label style={labelStyle}>Código do produto</label>
              <input
                type="text"
                placeholder="Ex.: COD001"
                value={formulario.codigo}
                onChange={(e) => atualizarCampo('codigo', e.target.value)}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Nome do produto *</label>
              <input
                type="text"
                placeholder="Ex.: Base Líquida Matte"
                value={formulario.nome}
                onChange={(e) => atualizarCampo('nome', e.target.value)}
                required
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '16px',
            marginBottom: '20px'
          }}>
            <div>
              <label style={labelStyle}>Marca</label>
              <input
                type="text"
                placeholder="Ex.: Natura, Avon..."
                value={formulario.marca}
                onChange={(e) => atualizarCampo('marca', e.target.value)}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Categoria</label>
              <select
                value={formulario.categoria}
                onChange={(e) => atualizarCampo('categoria', e.target.value)}
                style={inputStyle}
              >
                <option value="Maquiagem">Maquiagem</option>
                <option value="Skincare">Skincare</option>
                <option value="Perfumes">Perfumes</option>
                <option value="Corpo e Banho">Corpo e Banho</option>
              </select>
            </div>
          </div>

          <h3 style={{
            fontSize: '14px',
            color: '#334155',
            borderBottom: '1px solid #f1f5f9',
            paddingBottom: '10px'
          }}>
            Valores e estoque
          </h3>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '14px',
            marginBottom: '20px'
          }}>
            <div>
              <label style={labelStyle}>Preço de custo (R$)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formulario.precoCusto}
                onChange={(e) => atualizarCampo('precoCusto', e.target.value)}
                placeholder="0,00"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Preço de venda (R$) *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formulario.precoVenda}
                onChange={(e) => atualizarCampo('precoVenda', e.target.value)}
                required
                placeholder="0,00"
                style={inputStyle}
              />
            </div>

            {produtoEditando === null && (
              <div>
                <label style={labelStyle}>Quantidade para entrada</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={formulario.quantidade}
                  onChange={(e) => atualizarCampo('quantidade', e.target.value)}
                  style={inputStyle}
                />
              </div>
            )}

            <div>
              <label style={labelStyle}>Estoque mínimo</label>
              <input
                type="number"
                min="0"
                step="1"
                value={formulario.estoqueMinimo}
                onChange={(e) => atualizarCampo('estoqueMinimo', e.target.value)}
                style={inputStyle}
              />
            </div>
          </div>

          {produtoEditando === null && Number(formulario.quantidade) > 0 && (
            <div style={{
              background: '#faf5ff',
              border: '1px solid #e9d5ff',
              padding: '18px',
              borderRadius: '10px',
              marginBottom: '22px'
            }}>
              <h3 style={{
                fontSize: '14px',
                color: '#581c87',
                marginTop: 0
              }}>
                Registro da entrada no estoque
              </h3>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '14px'
              }}>
                <div>
                  <label style={labelStyle}>Origem da mercadoria *</label>
                  <select
                    value={formulario.origem}
                    onChange={(e) => atualizarCampo(
                      'origem',
                      e.target.value as OrigemEntrada
                    )}
                    style={inputStyle}
                  >
                    <option value="Compra sem nota fiscal">
                      Compra sem nota fiscal
                    </option>
                    <option value="Brinde recebido">
                      Brinde recebido
                    </option>
                    <option value="Estoque inicial">
                      Estoque inicial
                    </option>
                    <option value="Outra entrada">
                      Outra entrada
                    </option>
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Número do lote</label>
                  <input
                    type="text"
                    value={formulario.lote}
                    onChange={(e) => atualizarCampo('lote', e.target.value)}
                    placeholder="Número do lote, se houver"
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Data de validade</label>
                  <input
                    type="date"
                    value={formulario.validade}
                    onChange={(e) => atualizarCampo('validade', e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>

              <p style={{
                fontSize: '11px',
                color: '#7e22ce',
                marginBottom: 0
              }}>
                Ao salvar, a quantidade será adicionada ao estoque e a entrada será registrada no histórico de movimentações.
              </p>
            </div>
          )}

          {produtoEditando !== null && (
            <div style={{
              background: '#f8fafc',
              padding: '12px',
              borderRadius: '8px',
              marginBottom: '20px',
              color: '#475569',
              fontSize: '12px'
            }}>
              <strong>Estoque atual:</strong>{' '}
              {produtos.find((p) => p.id === produtoEditando)?.quantidade || 0} unidade(s).
              Para adicionar mais unidades, utilize o cadastro de uma nova entrada ou a tela Compras.
            </div>
          )}

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="submit"
              style={{
                backgroundColor: '#6d28d9',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                padding: '12px 24px',
                fontSize: '14px',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              {produtoEditando !== null
                ? 'Salvar alterações'
                : 'Cadastrar produto'}
            </button>

            <button
              type="button"
              onClick={cancelarEdicao}
              style={{
                backgroundColor: '#f1f5f9',
                color: '#64748b',
                border: 'none',
                borderRadius: '8px',
                padding: '12px 24px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Cancelar
            </button>
          </div>

          {mensagem && (
            <div style={{
              marginTop: '16px',
              padding: '12px',
              borderRadius: '8px',
              fontSize: '13px',
              backgroundColor: mensagem.includes('sucesso')
                ? '#f0fdf4'
                : '#fef2f2',
              color: mensagem.includes('sucesso')
                ? '#16a34a'
                : '#dc2626',
              border: `1px solid ${mensagem.includes('sucesso') ? '#86efac' : '#fecaca'}`
            }}>
              {mensagem}
            </div>
          )}
        </form>
      )}
    </div>
  )
}
