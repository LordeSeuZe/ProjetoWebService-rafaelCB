import { NextFunction, Request, Response } from 'express';
import * as pedidoService from '../services/pedidos.service';

//POST /pedidos
export async function criar(req: Request, res: Response, next: NextFunction) {
    try {
        const pedido = await pedidoService.criarPedido(req.body);
        return res.status(201).json(pedido);
    } catch (error) {
        return next(error);
    }
}

//GET /pedidos
export function listar(req: Request, res: Response) {
    const lista = pedidoService.listarPedidos();
    return res.status(200).json(lista);
}

//GET /pedidos/:id
export function buscarPorId(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id);
        const pedido = pedidoService.buscarPedidoPorId(id);
        return res.status(200).json(pedido);
    } catch (error) {
        return next(error);
    }
}