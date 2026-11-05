import 'dotenv/config';
import express, { Request, Response } from 'express';

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3001;

interface Produto {
    id: number;
    nome: string;
    preco: number;
    estoque: number;
}

const produtos: Produto[] = [
    { id: 1, nome: 'Mouse Gamer', preco: 150.0, estoque: 10 },
    { id: 2, nome: 'Teclado Mecânico', preco: 320.0, estoque: 5 },
    { id: 3, nome: 'Monitor 144Hz', preco: 950.0, estoque: 2 }
];

let proximoId = 4;

//GET
app.get('/produtos', (req: Request, res: Response) => {
    const correlationId = req.headers['x-correlation-id'] || 'sem-id';
    console.log(`[catalogoService] [${correlationId}] GET /produtos -> 200`);
    return res.status(200).json(produtos);
});

//GET :id
app.get('/produtos/:id', (req: Request, res: Response) => {
    const correlationId = req.headers['x-correlation-id'] || 'sem-id';
    const id = Number(req.params.id);
    const produto = produtos.find(p => p.id === id);

    if (!produto) {
        console.log(`[catalogoService] [${correlationId}] GET /produtos/${id} -> 404`);
        return res.status(404).json({
            mensagem: 'Esse produto nois não vai tá tendo',
            codigo: 'PRODUTO_NAO_ENCONTRADO'
        });
    }

    console.log(`[catalogoService] [${correlationId}] GET /produtos/${id} -> 200`);
    return res.status(200).json(produto);
});

//POST
app.post('/produtos', (req: Request, res: Response) => {
    const correlationId = req.headers['x-correlation-id'] || 'sem-id';
    const { nome, preco, estoque } = req.body;

    if (!nome || typeof preco !== 'number' || preco <= 0 || typeof estoque !== 'number' || estoque < 0) {
        console.log(`[catalogoService] [${correlationId}] POST /produtos -> 400`);
        return res.status(400).json({
            mensagem: 'Faz o favo, manda nome, preço e estoque certinho',
            codigo: 'DADOS_INVALIDOS'
        });
    }

    const novoProduto: Produto = {
        id: proximoId++,
        nome,
        preco,
        estoque
    };

    produtos.push(novoProduto);
    console.log(`[catalogoService] [${correlationId}] POST /produtos -> 201`);

    return res.status(201).json({
        mensagem: 'Produto cadastrado e tinindo!',
        produto: novoProduto
    });
});

//POST :id/reservas
app.post('/produtos/:id/reservas', (req: Request, res: Response) => {
    const correlationId = req.headers['x-correlation-id'] || 'sem-id';
    const id = Number(req.params.id);
    const { quantidade } = req.body;

    if (typeof quantidade !== 'number' || quantidade <= 0) {
        console.log(`[catalogoService] [${correlationId}] POST /produtos/${id}/reservas -> 400`);
        return res.status(400).json({
            mensagem: 'Faz o favo, a quantidade tem que ser maior que zero',
            codigo: 'QUANTIDADE_INVALIDA'
        });
    }

    const produto = produtos.find(p => p.id === id);

    if (!produto) {
        console.log(`[catalogoService] [${correlationId}] POST /produtos/${id}/reservas -> 404`);
        return res.status(404).json({
            mensagem: 'Esse produto nois não vai tá tendo',
            codigo: 'PRODUTO_NAO_ENCONTRADO'
        });
    }

    if (produto.estoque < quantidade) {
        console.log(`[catalogoService] [${correlationId}] POST /produtos/${id}/reservas -> 409`);
        return res.status(409).json({
            mensagem: 'Sem estoque suficiente chefe, baixa essa quantidade aí',
            codigo: 'ESTOQUE_INSUFICIENTE'
        });
    }

    produto.estoque -= quantidade;
    console.log(`[catalogoService] [${correlationId}] POST /produtos/${id}/reservas -> 200`);

    return res.status(200).json({
        produtoId: produto.id,
        reservado: quantidade,
        precoUnitario: produto.preco,
        estoqueRestante: produto.estoque
    });
});

app.listen(PORT, () => {
    console.log(`[catalogoService] Rodando na porta ${PORT}`);
});