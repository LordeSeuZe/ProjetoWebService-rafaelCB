import { fetchComTimeout } from '../lib/http-client';

const NOTIFICATION_URL = process.env.NOTIFICATION_URL;

if (!NOTIFICATION_URL) {
    throw new Error('NOTIFICATION_URL não configurada no .env');
}

//POST notificação (dependência secundária)
export async function enviarNotificacao(
    pedidoId: number,
    destino: string,
    correlationId: string
) {
    return fetchComTimeout(`${NOTIFICATION_URL}/notificacoes`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-correlation-id': correlationId
        },
        body: JSON.stringify({
            pedidoId,
            destino,
            mensagem: `Pedido ${pedidoId} confirmado`
        })
    });
}