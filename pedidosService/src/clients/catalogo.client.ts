import { AppError } from '../errors/AppError';
import { fetchComTimeout } from '../lib/http-client';

export type ReservaEstoque = {
    produtoId: number;
    reservado: number;
    precoUnitario: number;
    estoqueRestante: number;
};

const CATALOG_URL = process.env.CATALOG_URL;

if (!CATALOG_URL) {
    throw new Error('CATALOG_URL não configurada no .env');
}

//POST reserva no catálogo
export async function reservarEstoque(
    produtoId: number,
    quantidade: number,
    correlationId: string
): Promise<ReservaEstoque> {
    try {
        const resposta = await fetchComTimeout(
            `${CATALOG_URL}/produtos/${produtoId}/reservas`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-correlation-id': correlationId
                },
                body: JSON.stringify({ quantidade })
            }
        );

        const dados = await resposta.json().catch(() => ({}));

        if (!resposta.ok) {
            if (resposta.status === 400 || resposta.status === 404 || resposta.status === 409) {
                throw new AppError(
                    dados.mensagem ?? 'Deu ruim na reserva lá no catálogo',
                    resposta.status,
                    dados.codigo ?? 'ERRO_CATALOGO'
                );
            }

            throw new AppError(
                'Catálogo respondeu erro interno chefe',
                502,
                'CATALOGO_INDISPONIVEL'
            );
        }

        return dados as ReservaEstoque;
    } catch (error: any) {
        if (error instanceof AppError) {
            throw error;
        }

        if (error?.name === 'AbortError') {
            throw new AppError(
                'Catálogo demorou demais pra responder, desisti de esperar',
                504,
                'CATALOGO_TIMEOUT'
            );
        }

        throw new AppError(
            'Catálogo tá fora do ar no momento',
            502,
            'CATALOGO_INDISPONIVEL'
        );
    }
}