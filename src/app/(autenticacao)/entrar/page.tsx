import { redirect } from "next/navigation";
import { obterSessaoAutenticadaServidor } from "@/infraestrutura/firebase/sessaoServidor";
import { FormularioLogin } from "@/componentes/autenticacao/FormularioLogin";
import { CartaoSuperficie } from "@/componentes/interface/CartaoSuperficie";
import { normalizarDestinoPainel } from "@/dominio/notificacoes/linksSolicitacao";

export default async function PaginaEntrar({
  searchParams,
}: {
  readonly searchParams: Promise<{ retorno?: string }>;
}) {
  const destino = normalizarDestinoPainel((await searchParams).retorno);
  const sessaoAtiva = await obterSessaoAutenticadaServidor();

  if (sessaoAtiva) {
    redirect(destino);
  }

  return (
    <CartaoSuperficie preenchimento="amplo">
      <p className="text-xs tracking-[0.18em] text-mineral-500 uppercase">Acesso do assinante</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-mineral-950">
        Entrar na sua conta
      </h1>
      <p className="mt-1.5 mb-6 text-xs leading-relaxed text-mineral-700">
        Gerencie sua página editorial, portfólio, experiências e solicitações recebidas.
      </p>

      <FormularioLogin destinoAposLogin={destino} />
    </CartaoSuperficie>
  );
}
