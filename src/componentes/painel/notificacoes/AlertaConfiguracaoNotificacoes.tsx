import Link from "next/link";
export function AlertaConfiguracaoNotificacoes({ configurado }: { readonly configurado: boolean }) {
  if (configurado) return null;
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
    >
      <p>Você recebe solicitações no painel, mas ainda não configurou os alertas da equipe.</p>
      <Link href="/painel/notificacoes" className="font-semibold underline">
        Configurar notificações
      </Link>
    </div>
  );
}
