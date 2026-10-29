import 'dotenv/config';
import express, { Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const CATALOG_URL = process.env.CATALOG_URL;
const NOTIFICATION_URL = process.env.NOTIFICATION_URL;

if (!CATALOG_URL || !NOTIFICATION_URL) {
    throw new Error('CATALOG_URL ou NOTIFICATION_URL não configuradas no .env');
}

interface Pedido {
    id: number;
    produtoId: number;
    quantidade: number;
    clienteEmail: string;
    total: number;
    status: string;
    notificacaoStatus: 'enviada' | 'pendente';
}

const pedidos: Pedido[] = [];
let proximoId = 1;

//fetch com timeout
async function fetchComTimeout(url: string, options: RequestInit, timeoutMs = 3000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
        return await fetch(url, {
            ...options,
            signal: controller.signal
        });
    } finally {
        clearTimeout(timer);
    }
}

//GET
app.get('/pedidos', (req: Request, res: Response) => {
    const correlationId = String(req.headers['x-correlation-id'] || randomUUID());
    console.log(`[pedidosService] [${correlationId}] GET /pedidos -> 200`);
    return res.status(200).json(pedidos);
});

//GET :id
app.get('/pedidos/:id', (req: Request, res: Response) => {
    const correlationId = String(req.headers['x-correlation-id'] || randomUUID());
    const id = Number(req.params.id);
    const pedido = pedidos.find(p => p.id === id);

    if (!pedido) {
        console.log(`[pedidosService] [${correlationId}] GET /pedidos/${id} -> 404`);
        return res.status(404).json({
            mensagem: 'Esse pedido nois não vai tá tendo',
            codigo: 'PEDIDO_NAO_ENCONTRADO'
        });
    }

    console.log(`[pedidosService] [${correlationId}] GET /pedidos/${id} -> 200`);
    return res.status(200).json(pedido);
});

//POST
app.post('/pedidos', async (req: Request, res: Response) => {
    const correlationId = String(req.headers['x-correlation-id'] || randomUUID());
    const { produtoId, quantidade, clienteEmail } = req.body;

    //1. validar body
    if (!produtoId || typeof quantidade !== 'number' || quantidade <= 0 || !clienteEmail) {
        console.log(`[pedidosService] [${correlationId}] POST /pedidos -> 400`);
        return res.status(400).json({
            mensagem: 'Faz o favo, todos os campos do pedido devem ser preenchidos certinho',
            codigo: 'DADOS_INVALIDOS'
        });
    }

    //2. reservar estoque no Catálogo (dependência crítica)
    let precoUnitario = 0;

    try {
        const respostaCatalogo = await fetchComTimeout(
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

        if (!respostaCatalogo.ok) {
            const erroCatalogo = await respostaCatalogo.json().catch(() => ({}));

            if (respostaCatalogo.status === 400 || respostaCatalogo.status === 404 || respostaCatalogo.status === 409) {
                console.log(`[pedidosService] [${correlationId}] POST /pedidos -> ${respostaCatalogo.status}`);
                return res.status(respostaCatalogo.status).json({
                    mensagem: erroCatalogo.mensagem || 'Deu ruim lá no catálogo',
                    codigo: erroCatalogo.codigo || 'ERRO_CATALOGO'
                });
            }

            console.log(`[pedidosService] [${correlationId}] POST /pedidos -> 502`);
            return res.status(502).json({
                mensagem: 'Catálogo tá fora do ar chefe',
                codigo: 'CATALOGO_INDISPONIVEL'
            });
        }

        const dadosReserva = await respostaCatalogo.json();
        precoUnitario = dadosReserva.precoUnitario;
    } catch (err: any) {
        if (err.name === 'AbortError') {
            console.log(`[pedidosService] [${correlationId}] POST /pedidos -> 504 (timeout catálogo)`);
            return res.status(504).json({
                mensagem: 'Catálogo demorou demais pra responder, desisti de esperar',
                codigo: 'CATALOGO_TIMEOUT'
            });
        }

        console.log(`[pedidosService] [${correlationId}] POST /pedidos -> 502 (erro rede catálogo)`);
        return res.status(502).json({
            mensagem: 'Catálogo tá indisponível no momento',
            codigo: 'CATALOGO_INDISPONIVEL'
        });
    }

    //3. criar pedido
    const novoPedido: Pedido = {
        id: proximoId++,
        produtoId,
        quantidade,
        clienteEmail,
        total: Number((precoUnitario * quantidade).toFixed(2)),
        status: 'confirmado',
        notificacaoStatus: 'pendente'
    };

    pedidos.push(novoPedido);

    //4. notificar (dependência secundária - falha aqui não apaga o pedido)
    try {
        const respostaNotif = await fetchComTimeout(
            `${NOTIFICATION_URL}/notificacoes`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-correlation-id': correlationId
                },
                body: JSON.stringify({
                    pedidoId: novoPedido.id,
                    destino: novoPedido.clienteEmail,
                    mensagem: `Pedido ${novoPedido.id} confirmado!`
                })
            }
        );

        if (respostaNotif.ok) {
            novoPedido.notificacaoStatus = 'enviada';
        }
    } catch {
        console.log(`[pedidosService] [${correlationId}] Aviso: notificacoes-service falhou, pedido mantido como pendente`);
    }

    //5. responder
    console.log(`[pedidosService] [${correlationId}] POST /pedidos -> 201 (notificacao: ${novoPedido.notificacaoStatus})`);
    return res.status(201).json({
        mensagem: 'Chefe, pedido criado e tá tinindo!',
        pedido: novoPedido
    });
});

app.listen(PORT, () => {
    console.log(`[pedidosService] Rodando na porta ${PORT}`);
});