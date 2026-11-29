import { redirect } from "next/navigation";
import {
  exigirSessaoAutenticadaServidor,
  listarVinculosOrganizacaoServidor,
} from "@/infraestrutura/firebase/sessaoServidor";
import { carregarContextoCatalogoOrganizacaoServidor } from "@/infraestrutura/painel/leitorCatalogoOrganizacaoServidor";
import {
  ehCanalOrigemLinkValido,
  ehTipoPontoEntradaValido,
} from "@/dominio/links/construtorLinksPublicos";
import { CentralLinksPainel } from "@/componentes/painel/links/CentralLinksPainel";

export default async function PaginaLinksPainel({
  searchParams,
}: {
  readonly searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sessao = await exigirSessaoAutenticadaServidor();
  const vinculos = await listarVinculosOrganizacaoServidor(sessao.uid);
  const organizacaoAtiva = vinculos[0];

  if (!organizacaoAtiva) {
    redirect("/painel");
  }

  const contexto = await carregarContextoCatalogoOrganizacaoServidor(
    sessao,
    organizacaoAtiva.organizacaoId,
  );

  if (!contexto) {
    redirect("/painel");
  }

  const params = (await searchParams) ?? {};
  const origemBruta = Array.isArray(params.origem) ? params.origem[0] : params.origem;
  const destinoBruto = Array.isArray(params.destino) ? params.destino[0] : params.destino;

  return (
    <CentralLinksPainel
      identificadorPublico={contexto.organizacao.identificadorPublico}
      profissionais={contexto.profissionais}
      microfluxos={contexto.microfluxos}
      origemInicial={ehCanalOrigemLinkValido(origemBruta) ? origemBruta : "direto"}
      destinoInicial={ehTipoPontoEntradaValido(destinoBruto) ? destinoBruto : "vitrine"}
    />
  );
}

