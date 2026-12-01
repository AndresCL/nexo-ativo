import { redirect } from "next/navigation";
import { obterSessaoAutenticadaServidor } from "@/infraestrutura/firebase/sessaoServidor";
import { PainelVerificacaoEmail } from "@/componentes/autenticacao/PainelVerificacaoEmail";
import { CartaoSuperficie } from "@/componentes/interface/CartaoSuperficie";
import { normalizarDestinoPainel } from "@/dominio/notificacoes/linksSolicitacao";

interface PropriedadesPaginaVerificarEmail {
  readonly searchParams: Promise<{ oobCode?: string; retorno?: string }>;
}

export default async function PaginaVerificarEmail({
  searchParams,
}: PropriedadesPaginaVerificarEmail) {
  const [sessao, parametros] = await Promise.all([obterSessaoAutenticadaServidor(), searchParams]);

  const destino = normalizarDestinoPainel(parametros.retorno);
  if (sessao?.emailVerificado) {
    redirect(destino);
  }

  const codigoAcao = parametros.oobCode?.trim() || undefined;

  return (
    <CartaoSuperficie preenchimento="amplo">
      <p className="text-xs tracking-[0.18em] text-mineral-500 uppercase">Confirmação de conta</p>
      <h1 className="mt-2 mb-4 text-2xl font-bold tracking-tight text-mineral-950">
        Confirme seu endereço de e-mail
      </h1>

      <PainelVerificacaoEmail
        destinoAposLogin={destino}
        emailAtual={sessao?.email ?? null}
        codigoAcao={codigoAcao}
      />
    </CartaoSuperficie>
  );
}
