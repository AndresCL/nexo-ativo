"use client";

import type { ManipuladorSelecaoItemAcervo } from "./ItemAcaoVitrine";

import type { ReactNode } from "react";
import {
  obterAcoesPrincipaisVisiveis,
  type ConteudoPaginaPublicada,
  type ItemAcaoHome,
} from "@/dominio/entidades/paginaPublicada";
import {
  blocoSistemaEstaVisivel,
  marcaEstaFixaNoTopo,
  obterIdBlocoExperiencia,
  resolverOrdemBlocosVitrine,
} from "@/dominio/editorial/ordemBlocosVitrine";
import {
  agruparBlocosEmLinhasVitrine,
  podeUsarLarguraMetade,
} from "@/dominio/editorial/agrupamentoGridVitrine";
import {
  resolverNivelDestaqueVitrine,
  type NivelDestaqueVitrine,
} from "@/dominio/microfluxos/nivelDestaqueVitrine";
import {
  ehAcaoEquipe,
  obterVisibilidadeEquipe,
} from "@/dominio/editorial/posicionamentoEquipeVitrine";
import type { PreviaEquipeVitrine } from "@/dominio/editorial/previaEquipeVitrine";
import type { ModoExibicaoVideos, VideoYoutubeItem } from "@/dominio/objetos-valor/videoYoutube";
import type { ProdutoCatalogo, ServicoOrganizacao } from "@/dominio/entidades/catalogoConteudo";
import { combinarClasses } from "@/utilitarios/combinarClasses";
import { AcaoEquipeVitrine, type ManipuladorAcaoHome } from "./AcaoEquipeVitrine";
import { BarraRedesSociaisDiscreta } from "./BarraRedesSociaisDiscreta";
import { BotaoCompartilharVitrine } from "./BotaoCompartilharVitrine";
import { CabecalhoMarcaDiscreta } from "./IdentidadeETituloEditorial";
import { ItemAcaoVitrine } from "./ItemAcaoVitrine";

export interface PropriedadesListaBlocosVitrine {
  readonly pagina: ConteudoPaginaPublicada;
  readonly complementoChamada?: ReactNode;
  readonly aoAcionarItem?: ManipuladorAcaoHome;
  readonly aoSelecionarItemAcervo?: ManipuladorSelecaoItemAcervo;
  readonly previaEquipe?: PreviaEquipeVitrine;
  readonly videosYoutube?: readonly VideoYoutubeItem[];
  readonly modoExibicaoVideos?: ModoExibicaoVideos;
  readonly autoplayVideos?: boolean;
  readonly ocultarTituloVideos?: boolean;
  readonly produtos?: readonly ProdutoCatalogo[];
  readonly servicos?: readonly ServicoOrganizacao[];
  readonly alinhamentoDesktop?: "direita" | "centro";
  readonly className?: string;
}

export function ListaBlocosVitrine({
  pagina,
  complementoChamada,
  aoAcionarItem,
  aoSelecionarItemAcervo,
  previaEquipe,
  videosYoutube = [],
  modoExibicaoVideos = "carrossel",
  autoplayVideos = false,
  ocultarTituloVideos = false,
  produtos = [],
  servicos = [],
  alinhamentoDesktop = "direita",
  className,
}: PropriedadesListaBlocosVitrine) {
  const acoesVisiveis = obterAcoesPrincipaisVisiveis(pagina.acoesPrincipais).filter(
    (acao) => !ehAcaoEquipe(acao) || previaEquipe?.total !== 0,
  );

  const mapaAcoesPorBloco = new Map<string, ItemAcaoHome>();
  const idsAcoes: string[] = [];
  for (const acao of acoesVisiveis) {
    const idBloco = obterIdBlocoExperiencia(acao.id);
    if (!mapaAcoesPorBloco.has(idBloco)) {
      mapaAcoesPorBloco.set(idBloco, acao);
      idsAcoes.push(idBloco);
    }
  }

  const marcaNoFluxo =
    !marcaEstaFixaNoTopo(pagina.identidade) && blocoSistemaEstaVisivel("bloco:marca", pagina);
  const avaliacoesVisiveis =
    Boolean(complementoChamada) && blocoSistemaEstaVisivel("bloco:avaliacoes_google", pagina);
  const redesVisiveis = blocoSistemaEstaVisivel("bloco:redes_sociais", pagina);

  const idsDisponiveis: string[] = [
    ...(marcaNoFluxo ? ["bloco:marca"] : []),
    ...idsAcoes,
    ...(avaliacoesVisiveis ? ["bloco:avaliacoes_google"] : []),
    ...(redesVisiveis ? ["bloco:redes_sociais"] : []),
  ];

  const ordemResolvida = resolverOrdemBlocosVitrine(pagina.ordemBlocosVitrine, idsDisponiveis);

  if (ordemResolvida.length === 0) {
    return null;
  }

  const classeGap =
    pagina.espacamentoAcoes === "medio"
      ? "gap-4"
      : pagina.espacamentoAcoes === "amplo"
        ? "gap-6"
        : "gap-2.5";

  const temDestaqueExplicito = acoesVisiveis.some(
    (a) => resolverNivelDestaqueVitrine(a.nivelDestaque, a.destaquePrincipal) === "primario",
  );
  const mapaNivelDestaquePorBloco = new Map<string, NivelDestaqueVitrine>();
  let primeiroIndiceAcao = 0;
  for (const idBloco of ordemResolvida) {
    const acao = mapaAcoesPorBloco.get(idBloco);
    if (!acao) continue;
    const indiceAtual = primeiroIndiceAcao++;
    const nivelExpl = resolverNivelDestaqueVitrine(acao.nivelDestaque, acao.destaquePrincipal);
    const nivelResolvido: NivelDestaqueVitrine =
      !temDestaqueExplicito && nivelExpl === "terciario" && indiceAtual === 0
        ? "primario"
        : nivelExpl;
    mapaNivelDestaquePorBloco.set(idBloco, nivelResolvido);
  }

  const linhasVitrineBrutas = agruparBlocosEmLinhasVitrine(ordemResolvida, (idBloco) => {
    const acao = mapaAcoesPorBloco.get(idBloco);
    if (!acao || !podeUsarLarguraMetade(acao)) return null;
    const nivel = mapaNivelDestaquePorBloco.get(idBloco) ?? "terciario";
    return nivel === "primario" || nivel === "secundario" ? "botao" : "card";
  });

  const linhasVitrine: Array<
    | (typeof linhasVitrineBrutas)[number]
    | { readonly tipo: "par_destaque_desktop"; readonly idsBlocos: readonly [string, string] }
  > = [];

  for (let i = 0; i < linhasVitrineBrutas.length; i++) {
    const atual = linhasVitrineBrutas[i];
    const proximo = linhasVitrineBrutas[i + 1];
    if (atual?.tipo === "unico" && proximo?.tipo === "unico") {
      const nivelAtual = mapaNivelDestaquePorBloco.get(atual.idBloco);
      const nivelProximo = mapaNivelDestaquePorBloco.get(proximo.idBloco);
      if (
        (nivelAtual === "primario" && nivelProximo === "secundario") ||
        (nivelAtual === "secundario" && nivelProximo === "primario")
      ) {
        linhasVitrine.push({
          tipo: "par_destaque_desktop",
          idsBlocos: [atual.idBloco, proximo.idBloco],
        });
        i++;
        continue;
      }
    }
    if (atual) linhasVitrine.push(atual);
  }

  const centralizadoDesktop = alinhamentoDesktop === "centro";
  const classeLarguraBlocoDesktop = centralizadoDesktop
    ? "mx-auto w-full max-w-sm @5xl:max-w-lg"
    : "mx-auto w-full max-w-sm @5xl:mx-0 @5xl:ml-auto @5xl:max-w-md";

  return (
    <div
      data-testid="lista-blocos-vitrine"
      className={combinarClasses(
        "flex w-full min-w-0 flex-col items-center",
        centralizadoDesktop ? "@5xl:items-center" : "@5xl:items-end",
        classeGap,
        className,
      )}
    >
      {previaEquipe
        ? acoesVisiveis
          .filter(
            (acao) =>
              ehAcaoEquipe(acao) &&
              obterVisibilidadeEquipe(acao.posicionamentoEquipe, "antes_acoes").mobile,
          )
          .map((acao) => (
            <div
              key={`antes-${acao.id}`}
              className="mx-auto w-full max-w-sm @5xl:hidden"
            >
              <AcaoEquipeVitrine
                acao={acao}
                previa={previaEquipe}
                destaque={acao.destaquePrincipal}
                modoFundo={pagina.customizacaoTokens?.modoFundoEquipe}
                aoAcionarItem={aoAcionarItem}
              />
            </div>
          ))
        : null}

      {linhasVitrine.map((linha) => {
        if (linha.tipo === "par_destaque_desktop") {
          return (
            <div
              key={linha.idsBlocos.join("__")}
              data-linha-vitrine="par-destaque-desktop"
              className={combinarClasses(
                "flex flex-col gap-2.5 @5xl:grid @5xl:grid-cols-2",
                classeLarguraBlocoDesktop,
              )}
            >
              {linha.idsBlocos.map((idBloco) => {
                const acao = mapaAcoesPorBloco.get(idBloco);
                if (!acao) return null;
                const nivelDestaque = mapaNivelDestaquePorBloco.get(idBloco) ?? "terciario";
                return (
                  <div key={idBloco} data-bloco-vitrine={idBloco} className="min-w-0">
                    <ItemAcaoVitrine
                      acao={acao}
                      formato="inteiro"
                      nivelDestaque={nivelDestaque}
                      tipografiaId={pagina.tipografiaId}
                      aoAcionar={aoAcionarItem}
                    />
                  </div>
                );
              })}
            </div>
          );
        }

        if (linha.tipo === "par") {
          return (
            <div
              key={linha.idsBlocos.join("__")}
              data-linha-vitrine="par"
              className={combinarClasses(
                "grid grid-cols-2 gap-2.5",
                classeLarguraBlocoDesktop,
                linha.grupo === "botao" ? "items-start" : "items-stretch",
              )}
            >
              {linha.idsBlocos.map((idBloco) => {
                const acao = mapaAcoesPorBloco.get(idBloco);
                if (!acao) return null;
                const nivelDestaque = mapaNivelDestaquePorBloco.get(idBloco) ?? "terciario";
                return (
                  <div key={idBloco} data-bloco-vitrine={idBloco} className="min-w-0">
                    <ItemAcaoVitrine
                      acao={acao}
                      ehDestaque={nivelDestaque === "primario"}
                      nivelDestaque={nivelDestaque}
                      formatoCompacto
                      aoAcionarItem={aoAcionarItem}
                      aoSelecionarItemAcervo={aoSelecionarItemAcervo}
                      previaEquipe={previaEquipe}
                      modoFundoEquipe={pagina.customizacaoTokens?.modoFundoEquipe}
                      videosYoutube={videosYoutube}
                      modoExibicaoVideos={modoExibicaoVideos}
                      autoplayVideos={autoplayVideos}
                      ocultarTituloVideos={ocultarTituloVideos}
                      produtos={produtos}
                      servicos={servicos}
                    />
                  </div>
                );
              })}
            </div>
          );
        }

        if (linha.tipo === "metade_isolada") {
          const acao = mapaAcoesPorBloco.get(linha.idBloco);
          if (!acao) return null;
          const nivelDestaque = mapaNivelDestaquePorBloco.get(linha.idBloco) ?? "terciario";
          return (
            <div
              key={linha.idBloco}
              data-linha-vitrine="metade_isolada"
              data-bloco-vitrine={linha.idBloco}
              className={combinarClasses("flex justify-center", classeLarguraBlocoDesktop)}
            >
              <div className="w-1/2 min-w-0">
                <ItemAcaoVitrine
                  acao={acao}
                  ehDestaque={nivelDestaque === "primario"}
                  nivelDestaque={nivelDestaque}
                  formatoCompacto
                  aoAcionarItem={aoAcionarItem}
                  aoSelecionarItemAcervo={aoSelecionarItemAcervo}
                  previaEquipe={previaEquipe}
                  modoFundoEquipe={pagina.customizacaoTokens?.modoFundoEquipe}
                  videosYoutube={videosYoutube}
                  modoExibicaoVideos={modoExibicaoVideos}
                  autoplayVideos={autoplayVideos}
                  ocultarTituloVideos={ocultarTituloVideos}
                  produtos={produtos}
                  servicos={servicos}
                />
              </div>
            </div>
          );
        }

        const { idBloco } = linha;

        if (idBloco === "bloco:marca") {
          return (
            <div key={idBloco} className="w-full" data-bloco-vitrine="bloco:marca">
              <CabecalhoMarcaDiscreta
                identidade={pagina.identidade}
                tipografiaId={pagina.tipografiaId}
                varianteEspacamento="slot_experiencias"
              />
            </div>
          );
        }

        if (idBloco === "bloco:avaliacoes_google") {
          return (
            <div
              key={idBloco}
              data-bloco-vitrine="bloco:avaliacoes_google"
              className={combinarClasses(
                "flex w-full min-w-0 justify-center",
                centralizadoDesktop ? "@5xl:justify-center" : "@5xl:justify-end",
              )}
            >
              {complementoChamada}
            </div>
          );
        }

        if (idBloco === "bloco:redes_sociais") {
          return (
            <div key={idBloco} className="mb-6 w-full" data-bloco-vitrine="bloco:redes_sociais">
              <BarraRedesSociaisDiscreta
                redes={pagina.redesSociais}
                tamanho={pagina.tamanhoRedesSociais}
                alinharCentroNoMobile={false}
                className={combinarClasses(
                  "justify-center",
                  centralizadoDesktop ? "@5xl:justify-center" : "@5xl:justify-end",
                )}
                acaoFinal={
                  <BotaoCompartilharVitrine
                    identificadorPublico={pagina.identificadorPublico}
                    nomeExibicao={pagina.identidade.nomeExibicao}
                    subtituloCurto={pagina.identidade.subtituloCurto}
                  />
                }
              />
            </div>
          );
        }

        const acao = mapaAcoesPorBloco.get(idBloco);
        if (!acao) return null;
        const nivelDestaque = mapaNivelDestaquePorBloco.get(idBloco) ?? "terciario";

        return (
          <div
            key={idBloco}
            data-bloco-vitrine={idBloco}
            className={classeLarguraBlocoDesktop}
          >
            <ItemAcaoVitrine
              acao={acao}
              ehDestaque={nivelDestaque === "primario"}
              nivelDestaque={nivelDestaque}
              aoAcionarItem={aoAcionarItem}
              aoSelecionarItemAcervo={aoSelecionarItemAcervo}
              previaEquipe={previaEquipe}
              modoFundoEquipe={pagina.customizacaoTokens?.modoFundoEquipe}
              videosYoutube={videosYoutube}
              modoExibicaoVideos={modoExibicaoVideos}
              autoplayVideos={autoplayVideos}
              ocultarTituloVideos={ocultarTituloVideos}
              produtos={produtos}
              servicos={servicos}
            />
          </div>
        );
      })}
    </div>
  );
}

