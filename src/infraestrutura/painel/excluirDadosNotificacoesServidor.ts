import { createHash } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";
import { escopoProtecao } from "../notificacoes/protecaoAbusoServidor";

/** Chamado na exclusão da organização: os índices globais não pertencem à árvore dela. */
export async function excluirDadosNotificacoesOrganizacao(banco: Firestore, organizacaoId: string) {
  const escopo = escopoProtecao(organizacaoId);
  for (const nome of ["politicasNotificacoes", "suspensoesNotificacoes"]) {
    await banco.collection(nome).doc(escopo).delete();
  }
  for (const nome of ["consumoProtecaoNotificacoes", "alertasNotificacoes"]) {
    let quantidade: number;
    do {
      const pagina = await banco.collection(nome).where("escopo", "==", escopo).limit(200).get();
      quantidade = pagina.size;
      if (!quantidade) break;
      const lote = banco.batch();
      pagina.docs.forEach((doc) => lote.delete(doc.ref));
      await lote.commit();
    } while (quantidade === 200);
  }
  for (const nome of ["filaNotificacoesWhatsapp", "linksSolicitacoes", "linksAgendamentos"]) {
    let quantidade: number;
    do {
      const pagina = await banco
        .collection(nome)
        .where("organizacaoId", "==", organizacaoId)
        .limit(200)
        .get();
      quantidade = pagina.size;
      if (!quantidade) break;
      const lote = banco.batch();
      for (const doc of pagina.docs) {
        const mensagemId = doc.data().mensagemId;
        if (nome === "filaNotificacoesWhatsapp" && typeof mensagemId === "string") {
          lote.delete(
            banco
              .collection("eventosEntregaWhatsapp")
              .doc(createHash("sha256").update(mensagemId).digest("hex")),
          );
        }
        lote.delete(doc.ref);
      }
      await lote.commit();
    } while (quantidade === 200);
  }
}
