
import { useEffect, useMemo, useState } from 'react'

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

type Fornecedor = {
  id: number
  nome?: string
  razaoSocial?: string
  nomeFantasia?: string
}

type ItemCompra = {
  id: number
  produtoId: number
  codigo: string
  nome: string
  quantidade: number
  precoCusto: number
  lote: string
  validade: string
}

type Compra = {
  id: number
  fornecedorNome: string
  descricao: string
  categoria: string
  valor: number
  vencimento: string
  status: 'Pendente' | 'Pago'
  dataCompra: string
  numeroNota?: string
  dataPagamento?: string
  formaPagamento?: string
  itens?: ItemCompra[]
  entradaEstoqueRegistrada?: boolean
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

const CHAVE_COMPRAS = 'norma-contas-compras'
const CHAVE_PRODUTOS = 'norma-produtos'
const CHAVE_FORNECEDORES = 'norma-fornecedores'
const CHAVE_LOTES = 'norma-lotes'
const CHAVE_MOVIMENTACOES = 'norma-movimentacoes'

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #d1d5db',
  borderRadius: '8px',
  fontSize: '13px',
  boxSizing: 'border-box',
  outline: 'none'
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '13px',
  fontWeight: 600,
  color: '#374151',
  marginBottom: '6px'
}

function lerLocalStorage<T>(chave: string, padrao: T): T {
  try {
    const dados = localStorage.getItem(chave)
    return dados ? JSON.parse(dados) as T : padrao
  } catch {
    return padrao
  }
}

function nomeFornecedor(fornecedor: Fornecedor): string {
  return fornecedor.nomeFantasia ||
    fornecedor.nome ||
    fornecedor.razaoSocial ||
    ''
}

function moeda(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  })
}

export default function Compras() {
  const [compras, setCompras] = useState<Compra[]>([])
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([])
  const [buscaProduto, setBuscaProduto] = useState('')
  const [produtoSelecionado, setProdutoSelecionado] = useState<number | ''>('')

  const [fornecedorId, setFornecedorId] = useState('')
  const [numeroNota, setNumeroNota] = useState('')
  const [dataCompra, setDataCompra] = useState(
    new Date().toISOString().slice(0, 10)
  )
  const [vencimento, setVencimento] = useState(
    new Date().toISOString().slice(0, 10)
  )
  const [formaPagamento, setFormaPagamento] = useState('Boleto')
  const [status, setStatus] = useState<'Pendente' | 'Pago'>('Pendente')
  const [dataPagamento, setDataPagamento] = useState('')

  const [quantidade, setQuantidade] = useState('1')
  const [precoCusto, setPrecoCusto] = useState('')
  const [lote, setLote] = useState('')
  const [validade, setValidade] = useState('')

  const [itens, setItens] = useState<ItemCompra[]>([])
  const [mostrarNovoProduto, setMostrarNovoProduto] = useState(false)

  const [novoCodigo, setNovoCodigo] = useState('')
  const [novoNome, setNovoNome] = useState('')
  const [novaMarca, setNovaMarca] = useState('')
  const [novaCategoria, setNovaCategoria] = useState('Maquiagem')
  const [novoPrecoVenda, setNovoPrecoVenda] = useState('')

  const [buscaHistorico, setBuscaHistorico] = useState('')
  const [mensagem, setMensagem] = useState('')

  useEffect(() => {
    carregarDados()

    const atualizar = () => carregarDados()

    window.addEventListener('storage', atualizar)
    window.addEventListener('norma-dados-atualizados', atualizar)

    return () => {
      window.removeEventListener('storage', atualizar)
      window.removeEventListener('norma-dados-atualizados', atualizar)
    }
  }, [])

  function carregarDados() {
    setCompras(lerLocalStorage<Compra[]>(CHAVE_COMPRAS, []))
    setProdutos(lerLocalStorage<Produto[]>(CHAVE_PRODUTOS, []))

    const fornecedoresSalvos = lerLocalStorage<Fornecedor[]>(
      CHAVE_FORNECEDORES,
      lerLocalStorage<Fornecedor[]>('fornecedores', [])
    )

    setFornecedores(fornecedoresSalvos)
  }

  const fornecedorSelecionado = fornecedores.find(
    (f) => String(f.id) === fornecedorId
  )

  const nomeFornecedorSelecionado = fornecedorSelecionado
    ? nomeFornecedor(fornecedorSelecionado)
    : ''

  const totalCompra = useMemo(
    () => itens.reduce(
      (total, item) => total + item.quantidade * item.precoCusto,
      0
    ),
    [itens]
  )

  const produtosFiltrados = produtos.filter((produto) => {
    const termo = buscaProduto.toLowerCase().trim()

    return (
      produto.nome.toLowerCase().includes(termo) ||
      produto.codigo.toLowerCase().includes(termo)
    )
  })

  const comprasFiltradas = compras.filter((compra) => {
    const termo = buscaHistorico.toLowerCase().trim()

    return (
      (compra.fornecedorNome || '').toLowerCase().includes(termo) ||
      (compra.numeroNota || '').toLowerCase().includes(termo) ||
      (compra.descricao || '').toLowerCase().includes(termo)
    )
  })

  function limparFormulario() {
    setFornecedorId('')
    setNumeroNota('')
    setDataCompra(new Date().toISOString().slice(0, 10))
    setVencimento(new Date().toISOString().slice(0, 10))
    setFormaPagamento('Boleto')
    setStatus('Pendente')
    setDataPagamento('')
    setItens([])
    setBuscaProduto('')
    setProdutoSelecionado('')
    setQuantidade('1')
    setPrecoCusto('')
    setLote('')
    setValidade('')
    setMensagem('')
  }

  function adicionarProduto() {
    if (!produtoSelecionado) {
      alert('Selecione um produto.')
      return
    }

    const produto = produtos.find(
      (p) => p.id === Number(produtoSelecionado)
    )

    if (!produto) {
      alert('Produto não encontrado.')
      return
    }

    const qtd = Number(quantidade)
    const custo = Number(precoCusto.replace(',', '.'))

    if (!Number.isFinite(qtd) || qtd <= 0) {
      alert('Informe uma quantidade válida.')
      return
    }

    if (!Number.isFinite(custo) || custo <= 0) {
      alert('Informe um custo de compra válido.')
      return
    }

    const novoItem: ItemCompra = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      produtoId: produto.id,
      codigo: produto.codigo,
      nome: produto.nome,
      quantidade: qtd,
      precoCusto: custo,
      lote: lote.trim(),
      validade
    }

    setItens((anteriores) => [...anteriores, novoItem])

    setProdutoSelecionado('')
    setBuscaProduto('')
    setQuantidade('1')
    setPrecoCusto('')
    setLote('')
    setValidade('')
  }

  function removerItem(id: number) {
    setItens((anteriores) => anteriores.filter((item) => item.id !== id))
  }

  function cadastrarProdutoNaCompra() {
    if (!novoCodigo.trim() || !novoNome.trim()) {
      alert('Informe o código e o nome do produto.')
      return
    }

    const codigoExiste = produtos.some(
      (p) => p.codigo.toLowerCase() === novoCodigo.trim().toLowerCase()
    )

    if (codigoExiste) {
      alert('Já existe um produto cadastrado com esse código.')
      return
    }

    const custo = Number(precoCusto.replace(',', '.'))
    const qtd = Number(quantidade)
    const venda = Number(novoPrecoVenda.replace(',', '.'))

    if (!Number.isFinite(custo) || custo <= 0) {
      alert('Informe primeiro o custo unitário da nota fiscal.')
      return
    }

    if (!Number.isFinite(qtd) || qtd <= 0) {
      alert('Informe uma quantidade válida.')
      return
    }

    if (!Number.isFinite(venda) || venda < 0) {
      alert('Informe um preço de venda válido. Pode ser 0 para cadastrar depois.')
      return
    }

    const produto: Produto = {
      id: Date.now(),
      codigo: novoCodigo.trim(),
      nome: novoNome.trim(),
      marca: novaMarca.trim() || 'Norma Cosméticos',
      categoria: novaCategoria,
      precoCusto: custo,
      precoVenda: venda,
      quantidade: 0,
      estoqueMinimo: 5
    }

    const atualizados = [...produtos, produto]

    localStorage.setItem(CHAVE_PRODUTOS, JSON.stringify(atualizados))
    setProdutos(atualizados)

    const novoItem: ItemCompra = {
      id: Date.now() + 1,
      produtoId: produto.id,
      codigo: produto.codigo,
      nome: produto.nome,
      quantidade: qtd,
      precoCusto: custo,
      lote: lote.trim(),
      validade
    }

    setItens((anteriores) => [...anteriores, novoItem])

    setMostrarNovoProduto(false)
    setNovoCodigo('')
    setNovoNome('')
    setNovaMarca('')
    setNovaCategoria('Maquiagem')
    setNovoPrecoVenda('')
    setBuscaProduto('')
    setQuantidade('1')
    setPrecoCusto('')
    setLote('')
    setValidade('')

    window.dispatchEvent(new Event('norma-dados-atualizados'))

    alert('Produto cadastrado e adicionado à nota fiscal!')
  }

  function salvarCompra() {
    if (!fornecedorId || !nomeFornecedorSelecionado) {
      alert('Selecione um fornecedor.')
      return
    }

    if (!dataCompra) {
      alert('Informe a data da compra.')
      return
    }

    if (itens.length === 0) {
      alert('Adicione pelo menos um produto à nota fiscal.')
      return
    }

    if (status === 'Pendente' && !vencimento) {
      alert('Informe a data de vencimento da conta.')
      return
    }

    if (status === 'Pago' && !dataPagamento) {
      alert('Informe a data do pagamento.')
      return
    }

    if (numeroNota.trim()) {
      const notaDuplicada = compras.some(
        (compra) =>
          compra.numeroNota?.trim().toLowerCase() ===
            numeroNota.trim().toLowerCase() &&
          compra.fornecedorNome === nomeFornecedorSelecionado
      )

      if (notaDuplicada) {
        alert('Já existe uma compra cadastrada com esse número de nota para este fornecedor.')
        return
      }
    }

    const compraId = Date.now()
    const dataRegistro = new Date().toISOString()

    const novaCompra: Compra = {
      id: compraId,
      fornecedorNome: nomeFornecedorSelecionado,
      descricao: numeroNota.trim()
        ? `Compra - Nota fiscal ${numeroNota.trim()}`
        : 'Compra de mercadorias',
      categoria: 'Fornecedores / Mercadorias',
      valor: totalCompra,
      vencimento: status === 'Pago' ? dataPagamento : vencimento,
      status,
      dataCompra: new Date(`${dataCompra}T12:00:00`).toISOString(),
      numeroNota: numeroNota.trim(),
      dataPagamento: status === 'Pago' ? dataPagamento : undefined,
      formaPagamento,
      itens,
      entradaEstoqueRegistrada: true
    }

    const produtosAtuais = lerLocalStorage<Produto[]>(CHAVE_PRODUTOS, [])
    const lotesAtuais = lerLocalStorage<LoteEstoque[]>(CHAVE_LOTES, [])
    const movimentacoesAtuais = lerLocalStorage<MovimentacaoEstoque[]>(
      CHAVE_MOVIMENTACOES,
      []
    )
    const comprasAtuais = lerLocalStorage<Compra[]>(CHAVE_COMPRAS, [])

    const novosLotes: LoteEstoque[] = []
    const novasMovimentacoes: MovimentacaoEstoque[] = []

    const produtosAtualizados = produtosAtuais.map((produto) => {
      const itensDoProduto = itens.filter(
        (item) => item.produtoId === produto.id
      )

      if (itensDoProduto.length === 0) {
        return produto
      }

      const quantidadeComprada = itensDoProduto.reduce(
        (total, item) => total + item.quantidade,
        0
      )

      const ultimoItem = itensDoProduto[itensDoProduto.length - 1]

      return {
        ...produto,
        quantidade: produto.quantidade + quantidadeComprada,
        precoCusto: ultimoItem.precoCusto
      }
    })

    itens.forEach((item) => {
      const loteId = Date.now() + Math.floor(Math.random() * 1000000)

      const novoLote: LoteEstoque = {
        id: loteId,
        produtoId: item.produtoId,
        compraId,
        quantidadeInicial: item.quantidade,
        quantidadeDisponivel: item.quantidade,
        precoCusto: item.precoCusto,
        lote: item.lote || `COMPRA-${compraId}`,
        validade: item.validade,
        dataEntrada: dataRegistro,
        fornecedorNome: nomeFornecedorSelecionado
      }

      novosLotes.push(novoLote)

      const movimentacao: MovimentacaoEstoque = {
        id: Date.now() + Math.floor(Math.random() * 1000000),
        tipo: 'Entrada',
        produtoId: item.produtoId,
        produtoNome: item.nome,
        quantidade: item.quantidade,
        loteId,
        lote: novoLote.lote,
        data: dataRegistro,
        origemId: compraId,
        origem: numeroNota.trim()
          ? `Compra - NF ${numeroNota.trim()}`
          : 'Compra de mercadorias',
        pessoaNome: nomeFornecedorSelecionado
      }

      novasMovimentacoes.push(movimentacao)
    })

    const comprasAtualizadas = [...comprasAtuais, novaCompra]

    localStorage.setItem(CHAVE_COMPRAS, JSON.stringify(comprasAtualizadas))
    localStorage.setItem(CHAVE_PRODUTOS, JSON.stringify(produtosAtualizados))
    localStorage.setItem(CHAVE_LOTES, JSON.stringify([...lotesAtuais, ...novosLotes]))
    localStorage.setItem(
      CHAVE_MOVIMENTACOES,
      JSON.stringify([...movimentacoesAtuais, ...novasMovimentacoes])
    )

    setCompras(comprasAtualizadas)
    setProdutos(produtosAtualizados)

    window.dispatchEvent(new Event('norma-dados-atualizados'))

    limparFormulario()

    alert(
      'Compra registrada com sucesso!\n\n' +
      'O estoque foi atualizado e as movimentações foram registradas.'
    )
  }

  function alterarStatusCompra(id: number) {
    const compra = compras.find((c) => c.id === id)

    if (!compra) return

    const novoStatus = compra.status === 'Pago' ? 'Pendente' : 'Pago'

    if (
      novoStatus === 'Pago' &&
      !window.confirm('Confirma que esta compra foi paga?')
    ) {
      return
    }

    const atualizadas = compras.map((c) =>
      c.id === id
        ? {
            ...c,
            status: novoStatus,
            dataPagamento:
              novoStatus === 'Pago'
                ? new Date().toISOString().slice(0, 10)
                : undefined
          }
        : c
    )

    localStorage.setItem(CHAVE_COMPRAS, JSON.stringify(atualizadas))
    setCompras(atualizadas)

    window.dispatchEvent(new Event('norma-dados-atualizados'))
  }

  return (
    <div
      style={{
        padding: '24px',
        backgroundColor: '#f8fafc',
        minHeight: '100vh',
        fontFamily: 'Segoe UI, sans-serif'
      }}
    >
      <div
        style={{
          backgroundColor: '#581c87',
          borderRadius: '12px',
          padding: '20px 24px',
          color: 'white',
          marginBottom: '24px'
        }}
      >
        <h1 style={{ fontSize: '21px', margin: 0 }}>
          Compras e Notas Fiscais
        </h1>
        <p style={{ fontSize: '13px', opacity: 0.85, marginBottom: 0 }}>
          Registre suas compras, dê entrada nas mercadorias e acompanhe os pagamentos.
        </p>
      </div>

      <div
        style={{
          background: 'white',
          borderRadius: '14px',
          padding: '24px',
          marginBottom: '24px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
        }}
      >
        <h2 style={{ color: '#581c87', fontSize: '17px', marginTop: 0 }}>
          1. Dados da compra
        </h2>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px'
          }}
        >
          <div>
            <label style={labelStyle}>Fornecedor *</label>
            <select
              value={fornecedorId}
              onChange={(e) => setFornecedorId(e.target.value)}
              style={inputStyle}
            >
              <option value="">Selecione o fornecedor</option>
              {fornecedores.map((f) => (
                <option key={f.id} value={f.id}>
                  {nomeFornecedor(f)}
                </option>
              ))}
            </select>
            {fornecedores.length === 0 && (
              <small style={{ color: '#dc2626' }}>
                Cadastre um fornecedor antes de registrar a compra.
              </small>
            )}
          </div>

          <div>
            <label style={labelStyle}>Número da nota fiscal</label>
            <input
              value={numeroNota}
              onChange={(e) => setNumeroNota(e.target.value)}
              placeholder="Ex.: 000123"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Data da compra *</label>
            <input
              type="date"
              value={dataCompra}
              onChange={(e) => setDataCompra(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Forma de pagamento</label>
            <select
              value={formaPagamento}
              onChange={(e) => setFormaPagamento(e.target.value)}
              style={inputStyle}
            >
              <option value="Dinheiro">Dinheiro</option>
              <option value="Pix">Pix</option>
              <option value="Cartão">Cartão</option>
              <option value="Boleto">Boleto</option>
            </select>
          </div>

          <div>
            <label style={labelStyle}>Situação do pagamento</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'Pendente' | 'Pago')}
              style={inputStyle}
            >
              <option value="Pendente">Pendente</option>
              <option value="Pago">Pago</option>
            </select>
          </div>

          {status === 'Pendente' ? (
            <div>
              <label style={labelStyle}>Data de vencimento *</label>
              <input
                type="date"
                value={vencimento}
                onChange={(e) => setVencimento(e.target.value)}
                style={inputStyle}
              />
            </div>
          ) : (
            <div>
              <label style={labelStyle}>Data do pagamento *</label>
              <input
                type="date"
                value={dataPagamento}
                onChange={(e) => setDataPagamento(e.target.value)}
                style={inputStyle}
              />
            </div>
          )}
        </div>
      </div>

      <div
        style={{
          background: 'white',
          borderRadius: '14px',
          padding: '24px',
          marginBottom: '24px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
        }}
      >
        <h2 style={{ color: '#581c87', fontSize: '17px', marginTop: 0 }}>
          2. Produtos da nota fiscal
        </h2>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: '12px',
            alignItems: 'end'
          }}
        >
          <div>
            <label style={labelStyle}>Buscar produto por código ou nome</label>
            <input
              value={buscaProduto}
              onChange={(e) => {
                setBuscaProduto(e.target.value)
                setProdutoSelecionado('')
              }}
              placeholder="Digite o código ou nome"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Produto cadastrado</label>
            <select
              value={produtoSelecionado}
              onChange={(e) => {
                const id = e.target.value
                setProdutoSelecionado(id)

                const produto = produtos.find((p) => String(p.id) === id)
                if (produto) {
                  setPrecoCusto(String(produto.precoCusto || ''))
                }
              }}
              style={inputStyle}
            >
              <option value="">Selecione o produto</option>
              {produtosFiltrados.map((produto) => (
                <option key={produto.id} value={produto.id}>
                  {produto.codigo} - {produto.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={labelStyle}>Quantidade *</label>
            <input
              type="number"
              min="1"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Custo unitário (R$) *</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={precoCusto}
              onChange={(e) => setPrecoCusto(e.target.value)}
              placeholder="0,00"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Número do lote</label>
            <input
              value={lote}
              onChange={(e) => setLote(e.target.value)}
              placeholder="Número do lote"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Validade</label>
            <input
              type="date"
              value={validade}
              onChange={(e) => setValidade(e.target.value)}
              style={inputStyle}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '18px' }}>
          <button
            type="button"
            onClick={adicionarProduto}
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
            + Adicionar produto à nota
          </button>

          <button
            type="button"
            onClick={() => setMostrarNovoProduto(!mostrarNovoProduto)}
            style={{
              background: '#f3e8ff',
              color: '#581c87',
              border: '1px solid #d8b4fe',
              borderRadius: '8px',
              padding: '11px 18px',
              cursor: 'pointer',
              fontWeight: 600
            }}
          >
            + Cadastrar produto novo
          </button>
        </div>

        {mostrarNovoProduto && (
          <div
            style={{
              marginTop: '20px',
              padding: '18px',
              border: '1px solid #d8b4fe',
              background: '#faf5ff',
              borderRadius: '10px'
            }}
          >
            <h3 style={{ marginTop: 0, color: '#581c87', fontSize: '15px' }}>
              Cadastro rápido de produto
            </h3>

            <p style={{ fontSize: '12px', color: '#64748b' }}>
              O produto será cadastrado e incluído automaticamente nesta nota fiscal.
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '12px'
              }}
            >
              <div>
                <label style={labelStyle}>Código *</label>
                <input
                  value={novoCodigo}
                  onChange={(e) => setNovoCodigo(e.target.value)}
                  style={inputStyle}
                  placeholder="Código do produto"
                />
              </div>

              <div>
                <label style={labelStyle}>Nome *</label>
                <input
                  value={novoNome}
                  onChange={(e) => setNovoNome(e.target.value)}
                  style={inputStyle}
                  placeholder="Nome do produto"
                />
              </div>

              <div>
                <label style={labelStyle}>Marca</label>
                <input
                  value={novaMarca}
                  onChange={(e) => setNovaMarca(e.target.value)}
                  style={inputStyle}
                  placeholder="Marca"
                />
              </div>

              <div>
                <label style={labelStyle}>Categoria</label>
                <select
                  value={novaCategoria}
                  onChange={(e) => setNovaCategoria(e.target.value)}
                  style={inputStyle}
                >
                  <option value="Maquiagem">Maquiagem</option>
                  <option value="Skincare">Skincare</option>
                  <option value="Perfumes">Perfumes</option>
                  <option value="Corpo e Banho">Corpo e Banho</option>
                </select>
              </div>

              <div>
                <label style={labelStyle}>Preço de venda (R$)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={novoPrecoVenda}
                  onChange={(e) => setNovoPrecoVenda(e.target.value)}
                  style={inputStyle}
                  placeholder="0,00"
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
              <button
                type="button"
                onClick={cadastrarProdutoNaCompra}
                style={{
                  background: '#581c87',
                  color: 'white',
                  border: 0,
                  borderRadius: '8px',
                  padding: '10px 16px',
                  cursor: 'pointer'
                }}
              >
                Cadastrar e adicionar
              </button>

              <button
                type="button"
                onClick={() => setMostrarNovoProduto(false)}
                style={{
                  background: '#e5e7eb',
                  color: '#374151',
                  border: 0,
                  borderRadius: '8px',
                  padding: '10px 16px',
                  cursor: 'pointer'
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        <div style={{ marginTop: '24px' }}>
          <h3 style={{ fontSize: '15px', color: '#374151' }}>
            Itens adicionados ({itens.length})
          </h3>

          {itens.length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: '13px', textAlign: 'center', padding: '20px' }}>
              Nenhum produto adicionado à nota fiscal.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                    <th style={{ padding: '12px' }}>Código</th>
                    <th style={{ padding: '12px' }}>Produto</th>
                    <th style={{ padding: '12px' }}>Quantidade</th>
                    <th style={{ padding: '12px' }}>Custo unitário</th>
                    <th style={{ padding: '12px' }}>Total</th>
                    <th style={{ padding: '12px' }}>Lote / Validade</th>
                    <th style={{ padding: '12px' }}>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {itens.map((item) => (
                    <tr key={item.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td style={{ padding: '12px' }}>{item.codigo}</td>
                      <td style={{ padding: '12px', fontWeight: 600 }}>{item.nome}</td>
                      <td style={{ padding: '12px' }}>{item.quantidade}</td>
                      <td style={{ padding: '12px' }}>{moeda(item.precoCusto)}</td>
                      <td style={{ padding: '12px', fontWeight: 600 }}>
                        {moeda(item.quantidade * item.precoCusto)}
                      </td>
                      <td style={{ padding: '12px' }}>
                        {item.lote || '—'}
                        <br />
                        <small>{item.validade || 'Sem validade informada'}</small>
                      </td>
                      <td style={{ padding: '12px' }}>
                        <button
                          type="button"
                          onClick={() => removerItem(item.id)}
                          style={{
                            color: '#dc2626',
                            border: 0,
                            background: 'transparent',
                            cursor: 'pointer'
                          }}
                        >
                          Remover
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div
          style={{
            marginTop: '20px',
            padding: '18px',
            background: '#f3e8ff',
            borderRadius: '10px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px'
          }}
        >
          <span style={{ fontWeight: 600, color: '#581c87' }}>
            Total da nota fiscal
          </span>
          <strong style={{ fontSize: '23px', color: '#581c87' }}>
            {moeda(totalCompra)}
          </strong>
        </div>

        <button
          type="button"
          onClick={salvarCompra}
          style={{
            width: '100%',
            marginTop: '20px',
            padding: '14px',
            background: '#581c87',
            color: 'white',
            border: 0,
            borderRadius: '9px',
            fontSize: '15px',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          Registrar compra e dar entrada no estoque
        </button>
      </div>

      <div
        style={{
          background: 'white',
          borderRadius: '14px',
          padding: '24px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
        }}
      >
        <h2 style={{ color: '#581c87', fontSize: '17px', marginTop: 0 }}>
          3. Histórico de compras
        </h2>

        <input
          value={buscaHistorico}
          onChange={(e) => setBuscaHistorico(e.target.value)}
          placeholder="Buscar por fornecedor, nota fiscal ou descrição..."
          style={{ ...inputStyle, maxWidth: '420px', marginBottom: '18px' }}
        />

        {comprasFiltradas.length === 0 ? (
          <p style={{ color: '#94a3b8', textAlign: 'center', padding: '25px' }}>
            Nenhuma compra encontrada.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                  <th style={{ padding: '12px' }}>Data</th>
                  <th style={{ padding: '12px' }}>Nota fiscal</th>
                  <th style={{ padding: '12px' }}>Fornecedor</th>
                  <th style={{ padding: '12px' }}>Produtos</th>
                  <th style={{ padding: '12px' }}>Valor</th>
                  <th style={{ padding: '12px' }}>Pagamento</th>
                  <th style={{ padding: '12px' }}>Situação</th>
                  <th style={{ padding: '12px' }}>Ação</th>
                </tr>
              </thead>
              <tbody>
                {comprasFiltradas.slice().reverse().map((compra) => (
                  <tr key={compra.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '12px' }}>
                      {compra.dataCompra
                        ? new Date(compra.dataCompra).toLocaleDateString('pt-BR')
                        : '—'}
                    </td>
                    <td style={{ padding: '12px' }}>
                      {compra.numeroNota || '—'}
                    </td>
                    <td style={{ padding: '12px' }}>
                      {compra.fornecedorNome}
                    </td>
                    <td style={{ padding: '12px' }}>
                      {compra.itens?.length
                        ? `${compra.itens.length} item(ns)`
                        : compra.descricao}
                    </td>
                    <td style={{ padding: '12px', fontWeight: 600 }}>
                      {moeda(Number(compra.valor) || 0)}
                    </td>
                    <td style={{ padding: '12px' }}>
                      {compra.formaPagamento || '—'}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span
                        style={{
                          padding: '5px 9px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: 700,
                          background: compra.status === 'Pago' ? '#dcfce7' : '#fef3c7',
                          color: compra.status === 'Pago' ? '#166534' : '#92400e'
                        }}
                      >
                        {compra.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <button
                        type="button"
                        onClick={() => alterarStatusCompra(compra.id)}
                        style={{
                          border: 0,
                          background: 'transparent',
                          color: '#581c87',
                          cursor: 'pointer',
                          fontWeight: 600
                        }}
                      >
                        {compra.status === 'Pago' ? 'Reabrir' : 'Marcar pago'}
                      </button>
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
