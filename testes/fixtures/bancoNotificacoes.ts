import { randomUUID } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";

type Dados = Record<string, unknown>;
interface Snapshot {
  id: string | undefined;
  ref: Referencia;
  exists: boolean;
  data(): Dados | undefined;
}
interface Referencia {
  path: string;
  id: string | undefined;
  get(): Promise<Snapshot>;
  collection(nome: string): Consulta;
  update(dados: Dados): Promise<unknown>;
  set(dados: Dados): Promise<unknown>;
}
interface Consulta {
  doc(id?: string): Referencia;
  where(campo: string, operador: string, valor: unknown): Consulta;
  limit(valor: number): Consulta;
  orderBy(campo: string, direcao: string): Consulta;
  get(): Promise<{ docs: Snapshot[]; empty: boolean; size: number }>;
}
interface Transacao {
  get(ref: { path: string }): Promise<Snapshot>;
  set(ref: { path: string }, dados: Dados): unknown;
  update(ref: { path: string }, dados: Dados): unknown;
}

/** Firestore em memória com transações serializadas, rollback e consultas para testes sem rede. */
export function criarBancoNotificacoes(inicial: Record<string, Record<string, unknown>> = {}) {
  const documentos = new Map(Object.entries(inicial));
  const snapshot = (caminho: string) => ({
    id: caminho.split("/").at(-1),
    ref: documento(caminho),
    exists: documentos.has(caminho),
    data: () => documentos.get(caminho),
  });
  function documento(caminho: string): Referencia {
    return {
      path: caminho,
      id: caminho.split("/").at(-1),
      get: async () => snapshot(caminho),
      collection: (nome: string) => colecao(`${caminho}/${nome}`),
      update: async (dados: Record<string, unknown>) =>
        documentos.set(caminho, { ...documentos.get(caminho), ...dados }),
      set: async (dados: Record<string, unknown>) => documentos.set(caminho, dados),
    };
  }
  function colecao(
    caminho: string,
    filtros: Array<[string, string, unknown]> = [],
    limite = Infinity,
    ordem?: [string, string],
  ): Consulta {
    return {
      doc: (id = randomUUID()) => documento(`${caminho}/${id}`),
      where: (campo: string, operador: string, valor: unknown) =>
        colecao(caminho, [...filtros, [campo, operador, valor]], limite, ordem),
      limit: (valor: number) => colecao(caminho, filtros, valor, ordem),
      orderBy: (campo: string, direcao: string) =>
        colecao(caminho, filtros, limite, [campo, direcao]),
      get: async () => {
        let entradas = [...documentos].filter(
          ([path, dados]) =>
            path.startsWith(`${caminho}/`) &&
            path.split("/").length === caminho.split("/").length + 1 &&
            filtros.every(([campo, op, valor]) =>
              op === "=="
                ? dados[campo] === valor
                : op === "in"
                  ? (valor as unknown[]).includes(dados[campo])
                  : Number(dados[campo]) <= Number(valor),
            ),
        );
        if (ordem)
          entradas = entradas.sort(
            (a, b) =>
              String(a[1][ordem[0]]).localeCompare(String(b[1][ordem[0]])) *
              (ordem[1] === "desc" ? -1 : 1),
          );
        const docs = entradas.slice(0, limite).map(([path]) => snapshot(path));
        return { docs, empty: !docs.length, size: docs.length };
      },
    };
  }
  let trava: Promise<void> = Promise.resolve();
  const banco = {
    doc: (caminho: string) => documento(caminho),
    collection: (nome: string) => colecao(nome),
    runTransaction: async (executor: (tx: Transacao) => Promise<unknown>) => {
      const anterior = trava;
      let liberar!: () => void;
      trava = new Promise<void>((resolve) => {
        liberar = resolve;
      });
      await anterior;
      const escritas: Array<() => void> = [];
      try {
        const resultado = await executor({
          get: async (ref: { path: string }) => snapshot(ref.path),
          set: (ref: { path: string }, dados: Record<string, unknown>) =>
            escritas.push(() => {
              documentos.set(ref.path, dados);
            }),
          update: (ref: { path: string }, dados: Record<string, unknown>) =>
            escritas.push(() => {
              documentos.set(ref.path, { ...documentos.get(ref.path), ...dados });
            }),
        });
        escritas.forEach((escrever) => escrever());
        return resultado;
      } finally {
        liberar();
      }
    },
  };
  return { banco: banco as unknown as Firestore, documentos };
}
