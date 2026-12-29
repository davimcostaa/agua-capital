import Reservatorio from "@/components/Reservatorio";
import { obterMedicoes } from "@/lib/dados";
import { ReactNode } from "react";

/** As páginas são refeitas no servidor a cada 30 minutos, com as medições no HTML */
export const revalidate = 1800;

export default async function ReservatoriosLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Reservatorio iniciais={await obterMedicoes()} />
      {children}
    </>
  );
}
