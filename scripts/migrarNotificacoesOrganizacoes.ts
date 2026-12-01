import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { applicationDefault, cert, deleteApp, initializeApp } from "firebase-admin/app";
import { FieldPath, type Firestore } from "firebase-admin/firestore";
import { getFirestore } from "firebase-admin/firestore";
import { criarConfiguracaoEmailPadraoOrganizacao } from "../src/dominio/email/tiposEmailTransacional";
import { esquemaConfiguracaoEmailOrganizacao } from "../src/validacoes/esquemaConfiguracaoEmail";
import { esquemaConfiguracaoWhatsapp } from "../src/dominio/notificacoes/tiposNotificacoes";
import {
  esquemaPoliticaProtecao,
  POLITICA_GLOBAL,
  POLITICA_ORGANIZACAO,
} from "../src/dominio/notificacoes/politicaProtecao";
import { escopoProtecao } from "../src/infraestrutura/notificacoes/protecaoAbusoServidor";

interface RelatorioOrganizacao {
  organizacaoId: string;
  assinatura: { plano: unknown; situacao: unknown; origem: unknown };
  criar: string[];
  revisar: string[];
  documentosCriados: number;
}

function candidatosOrganizacao(orgId: string) {
  const orgPath = `organizacoes/${orgId}`;
  const escopo = escopoProtecao(orgId);
  return [
    {
      caminho: `${orgPath}/configuracoes/email`,
      dados: { ...criarConfiguracaoEmailPadraoOrganizacao(orgId) },
    },
    {
      caminho: `${orgPath}/configuracoes/whatsapp`,
      dados: {
        organizacaoId: orgId,
        habilitado: false,
        destinatarios: [],
        destinatariosAutorizados: false,
        incluirNomeFormulario: false,
        atualizadoEmIso: new Date().toISOString(),
      },
    },
    { caminho: `politicasNotificacoes/${escopo}`, dados: { politica: POLITICA_ORGANIZACAO } },
  ];
}

function candidatosGlobais() {
  return [{ caminho: "politicasNotificacoes/global", dados: { politica: POLITICA_GLOBAL } }];
}

/** Só cria documentos ausentes. Toda decisão é refeita dentro da transação ao executar. */
async function preencherAusentes(
  banco: Firestore,
  candidatos: Array<{ caminho: string; dados: Record<string, unknown> }>,
  executar: boolean,
  organizacoes: string[] = [],
) {
  if (!executar) return 0;
  if (candidatos.length > 400)
    throw new Error("Plano excede o limite seguro de uma transação. Restrinja a organização.");
  return banco.runTransaction(async (tx) => {
    const orgs = await Promise.all(
      organizacoes.map((id) => tx.get(banco.collection("organizacoes").doc(id))),
    );
    if (orgs.some((org) => !org.exists))
      throw new Error("Organização removida durante a migração.");
    const documentos = await Promise.all(candidatos.map((c) => tx.get(banco.doc(c.caminho))));
    // Valida existentes e padrões novos antes de escrever qualquer documento.
    candidatos.forEach((c, i) => {
      const dados = documentos[i]!.exists ? documentos[i]!.data() : c.dados;
      if (c.caminho.endsWith("/configuracoes/email")) {
        const config = esquemaConfiguracaoEmailOrganizacao.parse(dados);
        if (config.organizacaoId !== c.caminho.split("/")[1])
          throw new Error("Configuração pertence a outra organização.");
      } else if (c.caminho.endsWith("/configuracoes/whatsapp")) {
        const config = esquemaConfiguracaoWhatsapp.parse(dados);
        if (config.organizacaoId !== c.caminho.split("/")[1])
          throw new Error("Configuração pertence a outra organização.");
      } else esquemaPoliticaProtecao.parse(dados?.politica);
    });
    let criados = 0;
    candidatos.forEach((c, i) => {
      if (!documentos[i]!.exists) {
        tx.set(banco.doc(c.caminho), c.dados);
        criados++;
      }
    });
    if (criados)
      tx.set(banco.collection("registrosAuditoria").doc(), {
        acao: "MIGRACAO_NOTIFICACOES_V1",
        atorUsuarioId: "script-migracao-notificacoes-v1",
        detalhes: {
          documentosCriados: criados,
          caminhos: candidatos
            .filter((_, i) => !documentos[i]!.exists)
            .map((c) => c.caminho)
            .join(", "),
        },
        criadoEmIso: new Date().toISOString(),
      });
    return criados;
  });
}

export async function migrarNotificacoesOrganizacao(
  banco: Firestore,
  orgId: string,
  executar = false,
): Promise<RelatorioOrganizacao> {
  const org = banco.collection("organizacoes").doc(orgId);
  const candidatos = candidatosOrganizacao(orgId);
  const [docOrg, ...docs] = await Promise.all([
    org.get(),
    ...candidatos.map((c) => banco.doc(c.caminho).get()),
  ]);
  if (!docOrg!.exists) throw new Error("Organização não encontrada.");
  const assinatura = docOrg!.data()?.resumoDireitosPlano ?? {};
  const relatorio: RelatorioOrganizacao = {
    organizacaoId: orgId,
    assinatura: {
      plano: assinatura.planoCodigo ?? "ausente",
      situacao: assinatura.situacaoAssinatura ?? "ausente",
      origem: assinatura.origemAssinatura ?? "nao_informada",
    },
    criar: candidatos.filter((_, i) => !docs[i]!.exists).map((c) => c.caminho),
    revisar: [],
    documentosCriados: 0,
  };
  const email = esquemaConfiguracaoEmailOrganizacao.safeParse(docs[0]!.data());
  const whatsapp = esquemaConfiguracaoWhatsapp.safeParse(docs[1]!.data());
  if (docs[0]!.exists && (!email.success || email.data.organizacaoId !== orgId))
    relatorio.revisar.push(
      "Configuracao de e-mail invalida ou com varios destinatarios: preservar e escolher um e-mail manualmente.",
    );
  if (docs[1]!.exists && (!whatsapp.success || whatsapp.data.organizacaoId !== orgId))
    relatorio.revisar.push(
      "Configuracao WhatsApp invalida ou com varios destinatarios: escolher um e confirmar autorizacao.",
    );
  if (docs[2]!.exists && !esquemaPoliticaProtecao.safeParse(docs[2]!.data()?.politica).success)
    relatorio.revisar.push("Politica de protecao invalida: nao sera sobrescrita.");
  if (!docs[0]!.exists)
    relatorio.revisar.push("Confirmar destinatario de e-mail; nao usar automaticamente o login.");
  if (!whatsapp.success || !whatsapp.data.habilitado)
    relatorio.revisar.push("WhatsApp depende de destinatario autorizado e ativacao manual.");
  relatorio.revisar.push(
    "Conferir contrato/pagamento ou cortesia; este relatorio nao comprova quitacao.",
  );
  relatorio.documentosCriados = await preencherAusentes(banco, candidatos, executar, [orgId]);
  return relatorio;
}

export async function migrarPoliticaGlobalNotificacoes(banco: Firestore, executar = false) {
  const candidatos = candidatosGlobais();
  const docs = await Promise.all(candidatos.map((c) => banco.doc(c.caminho).get()));
  return {
    criar: candidatos.filter((_, i) => !docs[i]!.exists).map((c) => c.caminho),
    revisar:
      docs[0]!.exists && !esquemaPoliticaProtecao.safeParse(docs[0]!.data()?.politica).success
        ? ["Politica global invalida: revisar manualmente."]
        : [],
    documentosCriados: await preencherAusentes(banco, candidatos, executar),
  };
}

/** CLI: todas as organizações selecionadas e o global são aplicados juntas ou nada é gravado. */
export async function aplicarMigracaoNotificacoesAtomica(banco: Firestore, organizacoes: string[]) {
  if (!organizacoes.length || organizacoes.some((id) => !/^[^/]{1,120}$/.test(id)))
    throw new Error("Seleção de organizações inválida.");
  const ids = [...new Set(organizacoes)];
  return preencherAusentes(
    banco,
    [...candidatosGlobais(), ...ids.flatMap((id) => candidatosOrganizacao(id))],
    true,
    ids,
  );
}

export async function executarMigracaoNotificacoesCli() {
  const argumento = (nome: string) =>
    process.argv.find((a) => a.startsWith(`${nome}=`))?.slice(nome.length + 1);
  const projeto = argumento("--projeto");
  const ambiente = argumento("--ambiente");
  const executar = process.argv.includes("--executar");
  const orgAlvo = argumento("--organizacao");
  if (orgAlvo !== undefined && !/^[^/]{1,120}$/.test(orgAlvo))
    throw new Error("ID de organização inválido.");
  if (!projeto || !["emulador", "producao"].includes(ambiente ?? ""))
    throw new Error(
      "Informe --ambiente=emulador|producao e --projeto=ID. Sem --executar, apenas consulta.",
    );
  if (ambiente === "producao" && process.env.FIRESTORE_EMULATOR_HOST)
    throw new Error("Remova FIRESTORE_EMULATOR_HOST antes de consultar producao.");
  if (ambiente === "emulador") {
    if (!projeto.startsWith("demo-")) throw new Error("Use projeto demo- no emulador.");
    process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8080";
  }
  const caminhoCredencial = argumento("--credencial");
  if (caminhoCredencial && ambiente === "producao") {
    const credencial = JSON.parse(readFileSync(caminhoCredencial, "utf8"));
    if (credencial.project_id !== projeto)
      throw new Error("Projeto da credencial difere de --projeto.");
  }
  const app = initializeApp(
    {
      projectId: projeto,
      ...(ambiente === "producao"
        ? { credential: caminhoCredencial ? cert(caminhoCredencial) : applicationDefault() }
        : {}),
    },
    `migracao-notificacoes-${randomUUID()}`,
  );
  try {
    const banco = getFirestore(app);
    console.info(
      JSON.stringify({
        modo: executar ? "EXECUCAO" : "SIMULACAO_SEM_ESCRITA",
        ambiente,
        projeto,
        observacao: "Nenhuma mensagem, cobranca ou alteracao de assinatura sera realizada.",
      }),
    );
    console.info(JSON.stringify({ global: await migrarPoliticaGlobalNotificacoes(banco) }));
    const ids: string[] = [];
    if (orgAlvo) {
      ids.push(orgAlvo);
    } else {
      // Pagina somente IDs; documentos completos são conferidos antes da transação.
      let ultimoId: string | null = null;
      while (true) {
        let consulta = banco.collection("organizacoes").orderBy(FieldPath.documentId()).limit(100);
        if (ultimoId) consulta = consulta.startAfter(ultimoId);
        const pagina = await consulta.get();
        if (pagina.empty) break;
        ids.push(...pagina.docs.map((doc) => doc.id));
        ultimoId = pagina.docs.at(-1)!.id;
      }
    }
    for (const id of ids)
      console.info(JSON.stringify(await migrarNotificacoesOrganizacao(banco, id)));
    if (executar)
      console.info(
        JSON.stringify({
          documentosCriados: await aplicarMigracaoNotificacoesAtomica(banco, ids),
          atomicidade: "TODOS_OU_NENHUM",
        }),
      );
  } finally {
    await deleteApp(app);
  }
}
