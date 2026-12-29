import { Clima, ClimaReservatorio, DiaDeChuva, ReservatorioId } from "@/interfaces/interface";

const API_URL = "https://api.open-meteo.com/v1/forecast";

/**
 * O primeiro ponto é o lago, de onde vem o céu de agora. Os outros ficam rio acima:
 * o que enche a barragem é a chuva em toda a bacia, então a chuva é a média de todos.
 */
const PONTOS: Record<ReservatorioId, [latitude: number, longitude: number][]> = {
    descoberto: [[-15.7426, -48.2084], [-15.68, -48.19], [-15.61, -48.2]],
    santaMaria: [[-15.6747, -47.9798], [-15.68, -48.05]],
};

interface RespostaPonto {
    current: {
        temperature_2m: number;
        weather_code: number;
        cloud_cover: number;
        is_day: number;
        wind_speed_10m: number;
    };
    daily: {
        time: string[];
        precipitation_sum: (number | null)[];
        precipitation_probability_max: (number | null)[];
    };
}

/** Códigos da OMM usados pela Open-Meteo: descrição e força da chuva, de 0 a 1 */
function interpretar(codigo: number, dia: boolean): { descricao: string; chuva: number } {
    if (codigo >= 95) return { descricao: "Tempestade com raios", chuva: 1 };
    if (codigo === 82) return { descricao: "Pancadas fortes de chuva", chuva: 1 };
    if (codigo === 81) return { descricao: "Pancadas de chuva", chuva: 0.7 };
    if (codigo === 80) return { descricao: "Pancadas leves de chuva", chuva: 0.4 };
    if (codigo === 65 || codigo === 67) return { descricao: "Chuva forte", chuva: 1 };
    if (codigo === 63) return { descricao: "Chuva", chuva: 0.7 };
    if (codigo === 61 || codigo === 66) return { descricao: "Chuva fraca", chuva: 0.4 };
    if (codigo >= 51 && codigo <= 57) return { descricao: "Garoa", chuva: 0.22 };
    if (codigo === 45 || codigo === 48) return { descricao: "Neblina", chuva: 0 };
    if (codigo === 3) return { descricao: "Nublado", chuva: 0 };
    if (codigo === 2) return { descricao: "Parcialmente nublado", chuva: 0 };
    if (codigo === 1) return { descricao: "Poucas nuvens", chuva: 0 };
    return { descricao: dia ? "Céu limpo" : "Noite de céu limpo", chuva: 0 };
}

function media(valores: (number | null)[]): number | null {
    const validos = valores.filter((v): v is number => v !== null);
    return validos.length ? validos.reduce((a, b) => a + b, 0) / validos.length : null;
}

function resumir(pontos: RespostaPonto[]): ClimaReservatorio {
    const { current, daily } = pontos[0];
    const dia = current.is_day === 1;
    const { descricao, chuva } = interpretar(current.weather_code, dia);
    const nublado = chuva > 0 || current.weather_code === 45 || current.weather_code === 48;

    return {
        agora: {
            temperatura: Math.round(current.temperature_2m),
            descricao,
            chuva,
            nuvens: Math.max(current.cloud_cover / 100, nublado ? 0.85 : 0),
            vento: current.wind_speed_10m,
            dia,
            raios: current.weather_code >= 95,
        },
        dias: daily.time.map((data, i): DiaDeChuva => ({
            data,
            chuvaMm: media(pontos.map((p) => p.daily.precipitation_sum[i])),
            probabilidade: media(pontos.map((p) => p.daily.precipitation_probability_max[i])),
        })),
        // O fuso do pedido é o de Brasília, então este é o dia de hoje lá
        hoje: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date()),
    };
}

export async function buscarClima(): Promise<Clima> {
    const pontos = [...PONTOS.descoberto, ...PONTOS.santaMaria];
    const params = new URLSearchParams({
        latitude: pontos.map(([latitude]) => latitude).join(),
        longitude: pontos.map(([, longitude]) => longitude).join(),
        current: "temperature_2m,weather_code,cloud_cover,is_day,wind_speed_10m",
        daily: "precipitation_sum,precipitation_probability_max",
        timezone: "America/Sao_Paulo",
        past_days: "14",
        forecast_days: "7",
    });
    const resposta = await fetch(`${API_URL}?${params}`, {
        next: { revalidate: 900 },
        signal: AbortSignal.timeout(15000),
    });
    if (!resposta.ok) throw new Error(`Open-Meteo respondeu ${resposta.status}`);

    const dados: RespostaPonto[] = await resposta.json();
    const corte = PONTOS.descoberto.length;
    return { descoberto: resumir(dados.slice(0, corte)), santaMaria: resumir(dados.slice(corte)) };
}
