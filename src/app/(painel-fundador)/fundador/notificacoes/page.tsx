import { exigirSessaoFundadorServidor } from "@/infraestrutura/firebase/sessaoServidor";
import { obterServicosAdminFirebase } from "@/infraestrutura/firebase/adminFirebase";
import {
  esquemaPoliticaProtecao,
  POLITICA_GLOBAL,
  POLITICA_ORGANIZACAO,
} from "@/dominio/notificacoes/politicaProtecao";
import { escopoProtecao } from "@/infraestrutura/notificacoes/protecaoAbusoServidor";
import { ControleProtecaoNotificacoes } from "@/componentes/fundador/ControleProtecaoNotificacoes";

export const dynamic = "force-dynamic";
export default async function PaginaProtecaoNotificacoes({
  searchParams,
}: {
  searchParams: Promise<{ organizacao?: string }>;
}) {
  await exigirSessaoFundadorServidor();
  const { organizacao } = await searchParams;
  const org =
    typeof organizacao === "string" && /^[^/]{1,120}$/.test(organizacao) ? organizacao : null;
  const escopo = escopoProtecao(org);
  const banco = obterServicosAdminFirebase().bancoDadosAdmin;
  const [config, suspensao, alertas, consumo] = await Promise.all([
    banco.collection("politicasNotificacoes").doc(escopo).get(),
    banco.collection("suspensoesNotificacoes").doc(escopo).get(),
    banco.collection("alertasNotificacoes").orderBy("atualizadoEmIso", "desc").limit(30).get(),
    banco.collection("consumoProtecaoNotificacoes").where("escopo", "==", escopo).get(),
  ]);
  const politica = esquemaPoliticaProtecao.safeParse(
    config.data()?.politica ?? (org ? POLITICA_ORGANIZACAO : POLITICA_GLOBAL),
  );
  const hoje = new Date().toISOString();
  const consumoAtual = consumo.docs
    .map((d) => d.data())
    .filter(
      (d) =>
        d.canal === "whatsapp" &&
        d.janela === hoje.slice(0, d.periodo === "mes" ? 7 : d.periodo === "dia" ? 10 : 13),
    );
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-5">
      <h1 className="text-2xl font-bold">Proteção das notificações</h1>
      <p>
        Alertas e controles exclusivos da plataforma. Cotas usam janelas de calendário em UTC. A
        suspensão automática exige revisão e liberação manual.
      </p>
      <form className="flex flex-wrap items-end gap-3">
        <label>
          ID da organização (vazio para global)
          <input
            name="organizacao"
            defaultValue={org ?? ""}
            className="mt-1 block rounded border p-2"
          />
        </label>
        <button className="rounded border p-2" type="submit">
          Consultar / atualizar
        </button>
      </form>
      <section className="rounded border p-4">
        <h2 className="font-semibold">Consumo atual de tentativas</h2>
        {consumoAtual.length ? (
          <ul>
            {consumoAtual.map((d) => (
              <li key={String(d.periodo)}>
                {String(d.periodo)}: {String(d.quantidade)} / {String(d.limite)}
              </li>
            ))}
          </ul>
        ) : (
          <p>Nenhuma tentativa neste período.</p>
        )}
        <p>
          WhatsApp: {suspensao.data()?.suspenso ? "suspenso" : "liberado pelas regras deste escopo"}
          . {String(suspensao.data()?.motivo ?? "")}
        </p>
      </section>
      {politica.success ? (
        <ControleProtecaoNotificacoes
          key={escopo}
          organizacaoId={org}
          politica={politica.data}
          suspenso={suspensao.data()?.suspenso === true}
        />
      ) : (
        <p role="alert">Configuração inválida: envios bloqueados até correção pelo backend.</p>
      )}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Alertas recentes de toda a plataforma</h2>
        <p>
          Atualize esta página para consultar novos alertas. Não são enviados avisos pagos por
          WhatsApp.
        </p>
        {!alertas.size ? (
          <p>Nenhum alerta registrado.</p>
        ) : (
          <ul className="space-y-3">
            {alertas.docs.map((doc) => {
              const a = doc.data();
              return (
                <li key={doc.id} className="rounded border p-3">
                  <strong>{String(a.codigo)}</strong> · {String(a.organizacaoId ?? "Global")}
                  <br />
                  {String(a.atualizadoEmIso)}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
