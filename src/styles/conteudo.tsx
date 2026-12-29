"use client"
import styled from "styled-components"

/* Continua o fundo do lago: a cena termina e o texto começa no mesmo azul */
export const Artigo = styled.article`
    padding: 14px 28px 72px;
    background: linear-gradient(#062a38, #011f4b 420px);
    color: #dcebf5;
    font-size: 1.0625rem;
    line-height: 1.65;

    > * {
        max-width: 760px;
        margin-inline: auto;
    }

    h2 {
        margin-block: 56px 12px;
        font-size: clamp(1.375rem, 1.15rem + 0.9vw, 1.75rem);
        font-weight: 400;
        line-height: 1.25;
        color: white;
        text-wrap: balance;
    }

    /* O primeiro título aparece na dobra e convida a rolar */
    > h2:first-of-type {
        margin-top: 0;
        font-size: 1.1875rem;
    }

    h3 {
        margin-block: 32px 6px;
        font-size: 1.1875rem;
        font-weight: 400;
        line-height: 1.35;
        color: white;
    }

    p {
        margin-block: 0 14px;
    }

    strong {
        font-weight: 400;
        color: white;
    }

    a {
        color: #ffb066;
        text-underline-offset: 3px;
    }

    @media (max-width: 640px) {
        padding-inline: 16px;
        font-size: 1rem;
    }
`

export const Tabela = styled.table`
    width: 100%;
    margin-block: 20px;
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;

    th,
    td {
        padding: 12px 10px;
        border-bottom: 1px solid #2c4f78;
        font-weight: 400;
        text-align: right;
    }

    th:first-child {
        padding-left: 0;
        text-align: left;
    }

    thead th {
        color: #a9c8de;
    }

    tbody td:nth-child(2) {
        color: white;
        font-size: 1.25em;
    }

    @media (max-width: 640px) {
        font-size: 0.875rem;

        th,
        td {
            padding-inline: 5px;
        }

        th:last-child,
        td:last-child {
            display: none;
        }
    }
`
