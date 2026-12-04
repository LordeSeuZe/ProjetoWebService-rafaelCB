import { NextFunction, Request, Response } from 'express';
import * as pedidoService from '../services/pedidos.service';

//POST /pedidos
export async function criar(req: Request, res: Response, next: NextFunction) {
    try {
        const pedido = await pedidoService.criarPedido(req.body, res.locals.correlationId);
        return res.status(201).json(pedido);
    } catch (error) {
        return next(error);
    }
}

//GET /pedidos
export async function listar(_req: Request, res: Response, next: NextFunction) {
    try {
        const lista = await pedidoService.listarPedidos();
        return res.status(200).json(lista);
    } catch (error) {
        return next(error);
    }
}

//GET /pedidos/:id
export async function buscarPorId(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id);
        const pedido = await pedidoService.buscarPedidoPorId(id);
        return res.status(200).json(pedido);
    } catch (error) {
        return next(error);
    }
}