
import { useEffect, useState } from 'react'
import {
  type CaixaRegistro,
  lerCaixa,
  verificarRotinaCaixa,
  formatarData,
} from '../utils/caixa'

export default function CardStatusCaixa() {
  const [caixa, setCaixa] = useState<CaixaRegistro | null>(
    () => lerCaixa()
  )

  const [horaAtual, setHoraAtual] = useState(new Date())

  useEffect(() => {
    function atualizar() {
      const resultado = verificarRotinaCaixa()
      setCaixa(resultado.caixa)
      setHoraAtual(new Date())
    }

    atualizar()

    const intervalo = window.setInterval(atualizar, 30000)

    window.addEventListener(
      'norma-caixa-atualizado',
      atualizar
    )

    return () => {
      window.clearInterval(intervalo)

      window.removeEventListener(
        'norma-caixa-atualizado',
        atualizar
      )
    }
  }, [])

  if (caixa?.status === 'aberto') {
    return (
      <div
        style={{
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          borderRadius: '10px',
          padding: '10px 12px',
          marginBottom: '14px',
          color: '#166534',
          fontSize: '12px',
        }}
      >
        <strong>● CAIXA ABERTO</strong>

        <div style={{ marginTop: '5px' }}>
          Aberto em {formatarData(caixa.dataAbertura)}
          {' '}às {caixa.horaAbertura}
        </div>

        {horaAtual.getHours() >= 20 && (
          <div
            style={{
              marginTop: '6px',
              color: '#b45309',
              fontWeight: 'bold',
            }}
          >
            ⚠️ Atenção: o caixa ainda precisa ser fechado!
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      style={{
        background: '#f1f5f9',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '10px 12px',
        marginBottom: '14px',
        color: '#64748b',
        fontSize: '12px',
      }}
    >
      <strong>● CAIXA FECHADO</strong>

      {caixa?.fechamentoAutomatico && (
        <div
          style={{
            marginTop: '5px',
            color: '#b45309',
          }}
        >
          Fechado automaticamente à meia-noite.
        </div>
      )}

      {caixa?.dataFechamento && (
        <div style={{ marginTop: '5px' }}>
          Data do fechamento: {formatarData(caixa.dataFechamento)}
        </div>
      )}
    </div>
  )
}
