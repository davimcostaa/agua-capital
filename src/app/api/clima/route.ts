import { buscarClima } from "@/lib/clima";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        return NextResponse.json(await buscarClima(), {
            // A Open-Meteo atualiza o "agora" a cada 15 minutos
            headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=900" },
        });
    } catch (e) {
        console.error(e);
        return NextResponse.json(
            { erro: "Não foi possível obter o clima" },
            { status: 502, headers: { "Cache-Control": "no-store" } },
        );
    }
}
