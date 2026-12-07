"use client";

import { httpsCallable } from "firebase/functions";
import { useState, type FormEvent } from "react";
import type { CodigoPlanoAssinatura } from "@/dominio/entidades/autenticacaoEOrganizacao";
import type { ItemVisaoGeralOrganizacaoFundador } from "@/dominio/fundador/tiposPainelFundador";
import { obterServicosClienteFirebase } from "@/infraestrutura/firebase/clienteFirebase";

export interface ResultadoVinculoAssinaturaAsaasModal {
  readonly organizacaoId: string;
  readonly assinaturaAsaasId: string;
  readonly planoCodigo: CodigoPlanoAssinatura;
}

export interface PropriedadesModalVincularAssinaturaAsaasFundador {
  readonly organizacao: ItemVisaoGeralOrganizacaoFundador;
  readonly aoFechar: () => void;
  readonly aoConcluir: (resultado: ResultadoVinculoAssinaturaAsaasModal) => void;
}

export function ModalVincularAssinaturaAsaasFundador({
  organizacao,
  aoFechar,
  aoConcluir,
}: PropriedadesModalVincularAssinaturaAsaasFundador) {
  const [assinaturaAsaasId, setAssinaturaAsaasId] = useState("");
  const [planoCodigo, setPlanoCodigo] = useState<CodigoPlanoAssinatura>(
    organizacao.planoCodigo ?? "basico",
  );
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function manipularEnvio(evento: FormEvent) {
    evento.preventDefault();
    const idLimpo = assinaturaAsaasId.trim();
    if (!idLimpo) {
      setErro("Informe o ID da assinatura no Asaas (ex: sub_...).");
      return;
    }

    setEnviando(true);
    setErro(null);

    try {
      const { funcoesRemotas } = obterServicosClienteFirebase();
      const vincular = httpsCallable<
        {
          organizacaoId: string;
          assinaturaAsaasId: string;
          planoCodigo: CodigoPlanoAssinatura;
        },
        {
          organizacaoId: string;
          assinaturaAsaasId: string;
        }
      >(funcoesRemotas, "vincularAssinaturaAsaasFundador");

      const resposta = await vincular({
        organizacaoId: organizacao.id,
        assinaturaAsaasId: idLimpo,
        planoCodigo,
      });

      aoConcluir({
        organizacaoId: resposta.data.organizacaoId,
        assinaturaAsaasId: resposta.data.assinaturaAsaasId,
        planoCodigo,
      });
    } catch (erroCapturado) {
      setErro(
        erroCapturado instanceof Error
          ? erroCapturado.message
          : "Não foi possível vincular a assinatura do Asaas.",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-vincular-asaas"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="titulo-modal-vincular-asaas"
              className="text-lg font-semibold text-slate-900"
            >
              Vincular assinatura do Asaas
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Organização: <span className="font-medium text-slate-800">{organizacao.nome}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            disabled={enviando}
            className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            Fechar
          </button>
        </div>

        <form onSubmit={manipularEnvio} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="campo-assinatura-asaas-id"
              className="block text-xs font-medium text-slate-700"
            >
              ID da assinatura no Asaas
            </label>
            <input
              id="campo-assinatura-asaas-id"
              type="text"
              value={assinaturaAsaasId}
              onChange={(e) => setAssinaturaAsaasId(e.target.value)}
              placeholder="Ex: sub_000000000000"
              disabled={enviando}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              O sistema buscará valor, ciclo e forma de pagamento direto no Asaas para contabilizar no MRR.
            </p>
          </div>

          <div>
            <label
              htmlFor="campo-plano-vinculo-asaas"
              className="block text-xs font-medium text-slate-700"
            >
              Plano associado
            </label>
            <select
              id="campo-plano-vinculo-asaas"
              value={planoCodigo}
              onChange={(e) => setPlanoCodigo(e.target.value as CodigoPlanoAssinatura)}
              disabled={enviando}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              <option value="basico">Básico</option>
              <option value="profissional">Profissional</option>
              <option value="ilimitado">Ilimitado</option>
            </select>
          </div>

          {erro ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {erro}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={aoFechar}
              disabled={enviando}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={enviando}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {enviando ? "Vinculando..." : "Vincular e ativar MRR"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

