import { Dados, Medicao, MedicaoComparada, NivelPassado, ReservatorioId } from "@/interfaces/interface";

const API_URL = "https://www.ana.gov.br/sar/restportal/api/retornaMedicoes";
const SISTEMA_DF = "4";
/** A medição do dia pode ainda não ter saído; nesse caso, busca os dias anteriores. */
const MAX_DIAS = 7;
const DIA_MS = 24 * 60 * 60 * 1000;

const NOMES: Record<ReservatorioId, string> = {
    descoberto: "DESCOBERTO",
    santaMaria: "SANTA MARIA",
};

interface MedicaoAna {
    reservatorio: string | null;
    cota: string | null;
    volume: string | null;
    volumeUtil: string | null;
    data: string | null;
}

/** Formata como a API espera: "Mon Dec 21 2026 00:00:00 GMT-0300" (dia de Brasília). */
function formatarData(instante: Date): string {
    const partes = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Sao_Paulo",
        weekday: "short",
        month: "short",
        day: "2-digit",
        year: "numeric",
    }).formatToParts(instante);
    const parte = (tipo: string) => partes.find((p) => p.type === tipo)?.value;

    return `${parte("weekday")} ${parte("month")} ${parte("day")} ${parte("year")} 00:00:00 GMT-0300`;
}

/** A API usa "-" quando não há medição. */
function numero(valor: string | null | undefined): number | null {
    const n = parseFloat(valor ?? "");
    return Number.isFinite(n) ? n : null;
}

function extrair(registros: MedicaoAna[], nome: string): Medicao | null {
    const registro = registros.find((r) => r.reservatorio === nome);
    const volumePorc = numero(registro?.volumeUtil);
    if (!registro?.data || volumePorc === null) return null;

    return {
        cota: numero(registro.cota),
        volumeHm: numero(registro.volume),
        volumePorc,
        data: registro.data,
    };
}

async function buscarDia(instante: Date): Promise<MedicaoAna[]> {
    const params = new URLSearchParams({
        data: formatarData(instante),
        siglaUf: "",
        tipoSistema: SISTEMA_DF,
    });
    const resposta = await fetch(`${API_URL}?${params}`, {
        next: { revalidate: 1800 },
        signal: AbortSignal.timeout(15000),
    });
    if (!resposta.ok) throw new Error(`API da ANA respondeu ${resposta.status}`);

    const registros = await resposta.json();
    return Array.isArray(registros) ? registros : [];
}

/** "21/12/2026" em milissegundos, para contar dias entre medições. */
function emMs(data: string): number {
    const [dia, mes, ano] = data.split("/").map(Number);
    return Date.UTC(ano, mes - 1, dia);
}

const diasAtras = (dias: number) => new Date(Date.now() - dias * DIA_MS);

/** Medição mais recente de cada reservatório do DF. */
async function buscarAtuais(): Promise<Record<ReservatorioId, Medicao>> {
    let descoberto: Medicao | null = null;
    let santaMaria: Medicao | null = null;

    for (let dias = 0; dias < MAX_DIAS; dias++) {
        const registros = await buscarDia(diasAtras(dias));
        descoberto ??= extrair(registros, NOMES.descoberto);
        santaMaria ??= extrair(registros, NOMES.santaMaria);
        if (descoberto && santaMaria) return { descoberto, santaMaria };
    }

    throw new Error(`Sem medições da ANA nos últimos ${MAX_DIAS} dias`);
}

/** A comparação é um extra: se falhar, o nível atual aparece mesmo assim. */
async function buscarPassado(dias: number): Promise<MedicaoAna[]> {
    try {
        return await buscarDia(diasAtras(dias));
    } catch (e) {
        console.error(`Sem a medição de ${dias} dias atrás:`, e);
        return [];
    }
}

/**
 * A ANA pode responder com uma data diferente da pedida, então o intervalo é contado
 * pelas datas das medições, e só vale se ficar entre "min" e "max" dias.
 */
function comparar(atual: Medicao, registros: MedicaoAna[], nome: string, min: number, max: number): NivelPassado | null {
    const passada = extrair(registros, nome);
    if (!passada) return null;
    const dias = Math.round((emMs(atual.data) - emMs(passada.data)) / DIA_MS);
    return dias >= min && dias <= max ? { volumePorc: passada.volumePorc, diasAtras: dias } : null;
}

/** Nível atual de cada reservatório do DF, com o de uma semana e o de um ano antes. */
export async function buscarMedicoes(): Promise<Dados> {
    const [atuais, semana, ano] = await Promise.all([
        buscarAtuais(),
        buscarPassado(7),
        buscarPassado(365),
    ]);
    const completar = (id: ReservatorioId): MedicaoComparada => ({
        ...atuais[id],
        semanaPassada: comparar(atuais[id], semana, NOMES[id], 1, 10),
        anoPassado: comparar(atuais[id], ano, NOMES[id], 350, 380),
    });

    return { descoberto: completar("descoberto"), santaMaria: completar("santaMaria") };
}
