import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { notificacoesRepository } from './repositories/notificacoes.repository';

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3002;

//middleware de correlationId
app.use((req: Request, res: Response, next: NextFunction) => {
    const recebido = req.headers['x-correlation-id'];
    const correlationId = typeof recebido === 'string' ? recebido : randomUUID();
    res.locals.correlationId = correlationId;
    res.setHeader('x-correlation-id', correlationId);
    next();
});

//GET
app.get('/notificacoes', async (_req: Request, res: Response, next: NextFunction) => {
    try {
        const lista = await notificacoesRepository.listar();
        console.log(JSON.stringify({
            service: 'notificacoes',
            correlationId: res.locals.correlationId,
            action: 'listar_notificacoes',
            status: 'sucesso'
        }));
        return res.status(200).json(lista);
    } catch (error) {
        return next(error);
    }
});

//GET :id
app.get('/notificacoes/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = Number(req.params.id);
        const notificacao = await notificacoesRepository.buscarPorId(id);

        if (!notificacao) {
            return res.status(404).json({
                mensagem: 'Essa notificação nois não vai tá tendo',
                codigo: 'NOTIFICACAO_NAO_ENCONTRADA'
            });
        }

        return res.status(200).json(notificacao);
    } catch (error) {
        return next(error);
    }
});

//POST
app.post('/notificacoes', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { pedidoId, destino, mensagem } = req.body;
        const correlationId = res.locals.correlationId;

        if (!pedidoId || !destino || !mensagem) {
            return res.status(400).json({
                mensagem: 'Faz o favo, manda pedidoId, destino e mensagem certinho',
                codigo: 'DADOS_INVALIDOS'
            });
        }

        const notificacao = await notificacoesRepository.criar({
            pedidoId: Number(pedidoId),
            destino,
            mensagem
        });

        console.log(JSON.stringify({
            service: 'notificacoes',
            correlationId,
            action: 'registrar_notificacao',
            pedidoId,
            status: 'sucesso'
        }));

        return res.status(201).json(notificacao);
    } catch (error) {
        return next(error);
    }
});

//tratamento centralizado
app.use((_err: Error, _req: Request, res: Response, _next: NextFunction) => {
    return res.status(500).json({
        mensagem: 'Deu ruim no servidor de notificações chefe',
        codigo: 'ERRO_INTERNO'
    });
});

app.listen(PORT, () => {
    console.log(`[notificacoes-service] Tá tinindo na porta ${PORT}`);
});