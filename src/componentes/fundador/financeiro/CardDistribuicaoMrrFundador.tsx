import { useMemo } from "react";
import { CartaoSuperficie } from "@/componentes/interface/CartaoSuperficie";
import {
  agruparMrrPorContrato,
  type ItemOrganizacaoParaAgrupamentoMrr,
} from "@/dominio/fundador/agrupadorMrrPorContrato";
import { ValorMonetarioCentavos } from "@/dominio/objetos-valor/valorMonetarioCentavos";

export interface PropriedadesCardDistribuicaoMrrFundador {
  readonly organizacoes: readonly ItemOrganizacaoParaAgrupamentoMrr[];
}

export function CardDistribuicaoMrrFundador({
  organizacoes,
}: PropriedadesCardDistribuicaoMrrFundador) {
  const grupos = useMemo(() => agruparMrrPorContrato(organizacoes), [organizacoes]);

  return (
    <CartaoSuperficie>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-mineral-900">
            Detalhamento do MRR por valor e contrato
          </h3>
          <p className="mt-0.5 text-xs text-mineral-600">
            Assinaturas pagantes ativas agrupadas por mensalidade equivalente e ciclo.
          </p>
        </div>
      </div>

      {grupos.length === 0 ? (
        <p className="mt-4 text-xs text-mineral-500">
          Nenhuma assinatura pagante ativa encontrada para agrupar.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-marfim-200 text-[11px] uppercase tracking-wide text-mineral-500">
                <th className="py-2 pr-3 font-medium">Valor / Contrato</th>
                <th className="px-3 py-2 text-right font-medium">Clientes</th>
                <th className="px-3 py-2 text-right font-medium">MRR do grupo</th>
                <th className="py-2 pl-3 text-right font-medium">% do MRR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-marfim-100">
              {grupos.map((grupo) => (
                <tr key={grupo.chave} className="text-mineral-800">
                  <td className="py-2.5 pr-3">
                    <span className="font-semibold text-mineral-900">
                      {ValorMonetarioCentavos.deCentavos(
                        grupo.valorMensalCentavos,
                      ).formatarMoedaBrasileira()}
                      /mês
                    </span>{" "}
                    <span className="text-mineral-600">· {grupo.rotuloContrato}</span>
                  </td>
                  <td className="px-3 py-2.5 text-right font-medium">{grupo.quantidade}</td>
                  <td className="px-3 py-2.5 text-right font-semibold text-mineral-900">
                    {ValorMonetarioCentavos.deCentavos(
                      grupo.mrrTotalCentavos,
                    ).formatarMoedaBrasileira()}
                  </td>
                  <td className="py-2.5 pl-3 text-right text-mineral-600">
                    {grupo.percentualMrr}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </CartaoSuperficie>
  );
}

