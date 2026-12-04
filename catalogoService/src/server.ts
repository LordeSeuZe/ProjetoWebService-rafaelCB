import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { produtosRepository } from './repositories/produtos.repository';

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3001;

//middleware de correlationId
app.use((req: Request, res: Response, next: NextFunction) => {
    const recebido = req.headers['x-correlation-id'];
    const correlationId = typeof recebido === 'string' ? recebido : randomUUID();

    res.locals.correlationId = correlationId;
    res.setHeader('x-correlation-id', correlationId);

    next();
});

//GET
app.get('/produtos', async (_req: Request, res: Response, next: NextFunction) => {
    try {
        const produtos = await produtosRepository.listar();
        const formatados = produtos.map(p => ({
            ...p,
            preco: Number(p.preco)
        }));

        console.log(JSON.stringify({
            service: 'catalogo',
            correlationId: res.locals.correlationId,
            action: 'listar_produtos',
            status: 'sucesso'
        }));

        return res.status(200).json(formatados);
    } catch (error) {
        return next(error);
    }
});

//GET :id
app.get('/produtos/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = Number(req.params.id);
        const produto = await produtosRepository.buscarPorId(id);

        if (!produto) {
            console.log(JSON.stringify({
                service: 'catalogo',
                correlationId: res.locals.correlationId,
                action: 'buscar_produto',
                produtoId: id,
                status: 'nao_encontrado'
            }));

            return res.status(404).json({
                mensagem: 'Esse produto nois não vai tá tendo',
                codigo: 'PRODUTO_NAO_ENCONTRADO'
            });
        }

        console.log(JSON.stringify({
            service: 'catalogo',
            correlationId: res.locals.correlationId,
            action: 'buscar_produto',
            produtoId: id,
            status: 'sucesso'
        }));

        return res.status(200).json({
            ...produto,
            preco: Number(produto.preco)
        });
    } catch (error) {
        return next(error);
    }
});

//POST
app.post('/produtos', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { nome, preco, estoque } = req.body;

        if (!nome || typeof preco !== 'number' || preco <= 0 || typeof estoque !== 'number' || estoque < 0) {
            return res.status(400).json({
                mensagem: 'Faz o favo, manda nome, preço e estoque certinho',
                codigo: 'DADOS_INVALIDOS'
            });
        }

        const novoProduto = await produtosRepository.criar({ nome, preco, estoque });

        console.log(JSON.stringify({
            service: 'catalogo',
            correlationId: res.locals.correlationId,
            action: 'criar_produto',
            produtoId: novoProduto.id,
            status: 'sucesso'
        }));

        return res.status(201).json({
            mensagem: 'Produto cadastrado e tinindo!',
            produto: {
                ...novoProduto,
                preco: Number(novoProduto.preco)
            }
        });
    } catch (error) {
        return next(error);
    }
});

//POST :id/reservas
app.post('/produtos/:id/reservas', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = Number(req.params.id);
        const { quantidade } = req.body;
        const correlationId = res.locals.correlationId;

        if (typeof quantidade !== 'number' || !Number.isInteger(quantidade) || quantidade <= 0) {
            console.log(JSON.stringify({
                service: 'catalogo',
                correlationId,
                action: 'reservar_estoque',
                produtoId: id,
                status: 'quantidade_invalida'
            }));

            return res.status(400).json({
                mensagem: 'Faz o favo, a quantidade tem que ser maior que zero',
                codigo: 'QUANTIDADE_INVALIDA'
            });
        }

        const produto = await produtosRepository.buscarPorId(id);

        if (!produto) {
            console.log(JSON.stringify({
                service: 'catalogo',
                correlationId,
                action: 'reservar_estoque',
                produtoId: id,
                status: 'produto_nao_encontrado'
            }));

            return res.status(404).json({
                mensagem: 'Esse produto nois não vai tá tendo',
                codigo: 'PRODUTO_NAO_ENCONTRADO'
            });
        }

        if (produto.estoque < quantidade) {
            console.log(JSON.stringify({
                service: 'catalogo',
                correlationId,
                action: 'reservar_estoque',
                produtoId: id,
                quantidade,
                status: 'estoque_insuficiente'
            }));

            return res.status(409).json({
                mensagem: 'Sem estoque suficiente chefe, baixa essa quantidade aí',
                codigo: 'ESTOQUE_INSUFICIENTE'
            });
        }

        const atualizado = await produtosRepository.reservarEstoque(id, quantidade);

        console.log(JSON.stringify({
            service: 'catalogo',
            correlationId,
            action: 'reservar_estoque',
            produtoId: id,
            quantidade,
            status: 'sucesso'
        }));

        return res.status(200).json({
            produtoId: atualizado.id,
            reservado: quantidade,
            precoUnitario: Number(atualizado.preco),
            estoqueRestante: atualizado.estoque
        });
    } catch (error) {
        return next(error);
    }
});

//tratamento centralizado (evita stack trace se o PostgreSQL cair)
app.use((_err: Error, _req: Request, res: Response, _next: NextFunction) => {
    return res.status(500).json({
        mensagem: 'Deu ruim no servidor ou no banco chefe',
        codigo: 'ERRO_INTERNO'
    });
});

app.listen(PORT, () => {
    console.log(`[catalogo-service] Tá tinindo na porta ${PORT}`);
});