import type { MetricasGeograficasDiarias } from "@/dominio/analytics/tiposMetricasGeograficas";
import { obterServicosAdminFirebase } from "@/infraestrutura/firebase/adminFirebase";

export async function carregarMetricasGeograficasOrganizacaoServidor(
  organizacaoId: string,
): Promise<readonly MetricasGeograficasDiarias[]> {
  try {
    const { bancoDadosAdmin } = obterServicosAdminFirebase();
    const snap = await bancoDadosAdmin
      .collection("organizacoes")
      .doc(organizacaoId)
      .collection("metricasGeograficasDiarias")
      .orderBy("dataIso", "desc")
      .limit(365)
      .get();

    return snap.docs.map((doc) => {
      const dados = doc.data() as Partial<MetricasGeograficasDiarias>;
      return {
        dataIso: dados.dataIso ?? doc.id,
        ...(typeof dados.totalSessoesComLocalizacao === "number"
          ? { totalSessoesComLocalizacao: dados.totalSessoesComLocalizacao }
          : {}),
        ...(dados.porPais ? { porPais: dados.porPais } : {}),
        ...(dados.porCidade ? { porCidade: dados.porCidade } : {}),
        ...(dados.atualizadoEmIso ? { atualizadoEmIso: dados.atualizadoEmIso } : {}),
      };
    });
  } catch {
    return [];
  }
}

