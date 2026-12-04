import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import pedidosRoutes from './routes/pedidos.routes';
import { AppError } from './errors/AppError';
import { correlationMiddleware } from './middlewares/correlation.middleware';

const app = express();
app.use(express.json());
app.use(correlationMiddleware);

const PORT = process.env.PORT || 3000;

app.use(pedidosRoutes);

//tratamento centralizado de erros (sem stack trace para o cliente)
app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            mensagem: err.message,
            codigo: err.codigo
        });
    }

    return res.status(500).json({
        mensagem: 'Deu ruim no servidor chefe',
        codigo: 'ERRO_INTERNO'
    });
});

app.listen(PORT, () => {
    console.log(`[pedidos-service] Tá tinindo na porta ${PORT}`);
});