import { buscarMedicoes } from "@/lib/ana";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const dados = await buscarMedicoes();
        return NextResponse.json(dados, {
            // A ANA atualiza uma vez por dia: a CDN guarda a resposta por 30 minutos.
            headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400" },
        });
    } catch (e) {
        console.error(e);
        return NextResponse.json(
            { erro: "Não foi possível obter os dados da ANA" },
            { status: 502, headers: { "Cache-Control": "no-store" } },
        );
    }
}
