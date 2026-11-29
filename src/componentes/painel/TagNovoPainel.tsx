export const NOVIDADES_PAINEL = {
  links: true,
  ajuda: true,
} as const;

export function TagNovoPainel({
  invertido = false,
}: {
  readonly invertido?: boolean;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
        invertido
          ? "bg-white/20 text-white"
          : "bg-emerald-100 text-emerald-800"
      }`}
    >
      Novo
    </span>
  );
}

