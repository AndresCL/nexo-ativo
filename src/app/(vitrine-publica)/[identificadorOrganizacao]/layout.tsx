import type { ReactNode } from "react";
import { MolduraVitrinePublica } from "@/componentes/editorial/MolduraVitrinePublica";

export default function LayoutVitrinePublica({ children }: { readonly children: ReactNode }) {
  return <MolduraVitrinePublica>{children}</MolduraVitrinePublica>;
}
