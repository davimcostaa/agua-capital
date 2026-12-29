export type ReservatorioId = "descoberto" | "santaMaria";

export interface NivelPassado {
    /** Volume útil, em % */
    volumePorc: number;
    /** Dias entre esta medição e a atual */
    diasAtras: number;
}

export interface Medicao {
    /** Cota do reservatório, em metros */
    cota: number | null;
    /** Volume armazenado, em hm³ */
    volumeHm: number | null;
    /** Volume útil, em % */
    volumePorc: number;
    /** Data da medição, no formato dd/mm/aaaa */
    data: string;
}

export interface MedicaoComparada extends Medicao {
    /** Cerca de uma semana antes; null se a ANA não tiver o dado */
    semanaPassada: NivelPassado | null;
    /** Cerca de um ano antes; null se a ANA não tiver o dado */
    anoPassado: NivelPassado | null;
}

export type Dados = Record<ReservatorioId, MedicaoComparada>;

export interface CeuAgora {
    /** Em °C */
    temperatura: number;
    descricao: string;
    /** Força da chuva, de 0 a 1 */
    chuva: number;
    /** Cobertura de nuvens, de 0 a 1 */
    nuvens: number;
    /** Em km/h */
    vento: number;
    dia: boolean;
    raios: boolean;
}

export interface DiaDeChuva {
    /** aaaa-mm-dd */
    data: string;
    chuvaMm: number | null;
    /** Em %; null nos dias que já passaram sem registro */
    probabilidade: number | null;
}

export interface ClimaReservatorio {
    agora: CeuAgora;
    /** Do passado recente até os próximos dias */
    dias: DiaDeChuva[];
    /** aaaa-mm-dd, em Brasília */
    hoje: string;
}

export type Clima = Record<ReservatorioId, ClimaReservatorio>;
