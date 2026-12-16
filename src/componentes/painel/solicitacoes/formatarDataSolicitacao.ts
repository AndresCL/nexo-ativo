const FUSO_HORARIO_PADRAO = "America/Sao_Paulo";

const formatadorDataCurta = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  timeZone: FUSO_HORARIO_PADRAO,
});

const formatadorDataCompleta = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: FUSO_HORARIO_PADRAO,
});

const formatadorHora = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: FUSO_HORARIO_PADRAO,
});

function converterDataValida(iso: string): Date | null {
  if (!iso) return null;
  const data = new Date(iso);
  return Number.isNaN(data.getTime()) ? null : data;
}

export function formatarDataHoraCurtaSolicitacao(iso: string): string {
  const data = converterDataValida(iso);
  if (!data) return "";
  return `${formatadorDataCurta.format(data)} · ${formatadorHora.format(data)}`;
}

export function formatarDataHoraCompletaSolicitacao(iso: string): string {
  const data = converterDataValida(iso);
  if (!data) return "";
  return `${formatadorDataCompleta.format(data)} às ${formatadorHora.format(data)}`;
}

