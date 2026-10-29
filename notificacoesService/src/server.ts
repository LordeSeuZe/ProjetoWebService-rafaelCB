import 'dotenv/config';
import express, { Request, Response } from 'express';

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3002;

interface Notificacao {
    id: number;
    pedidoId: number;
    destino: string;
    mensagem: string;
    enviadaEm: string;
}

const notificacoes: Notificacao[] = [];
let proximoId = 1;

//GET
app.get('/notificacoes', (req: Request, res: Response) => {
    const correlationId = req.headers['x-correlation-id'] || 'sem-id';
    console.log(`[notificacoesService] [${correlationId}] GET /notificacoes -> 200`);
    return res.status(200).json(notificacoes);
});

//POST
app.post('/notificacoes', (req: Request, res: Response) => {
    const correlationId = req.headers['x-correlation-id'] || 'sem-id';
    const { pedidoId, destino, mensagem } = req.body;

    if (!pedidoId || !destino || !mensagem) {
        console.log(`[notificacoesService] [${correlationId}] POST /notificacoes -> 400`);
        return res.status(400).json({
            mensagem: 'Faz o favo, todos os campos da notificação são obrigatórios',
            codigo: 'DADOS_INVALIDOS'
        });
    }

    const novaNotificacao: Notificacao = {
        id: proximoId++,
        pedidoId,
        destino,
        mensagem,
        enviadaEm: new Date().toISOString()
    };

    notificacoes.push(novaNotificacao);
    console.log(`[notificacoesService] [${correlationId}] POST /notificacoes -> 201`);

    return res.status(201).json({
        mensagem: 'Notificação disparada com sucesso!',
        notificacao: novaNotificacao
    });
});

app.listen(PORT, () => {
    console.log(`[notificacoesService] Rodando na porta ${PORT}`);
});