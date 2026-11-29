import { redirect } from "next/navigation";

export default function PaginaQrCodesRedirecionamento() {
  redirect("/painel/links?origem=qrcode");
}
