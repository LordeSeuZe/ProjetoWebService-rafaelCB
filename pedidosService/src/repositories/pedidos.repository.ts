import { prisma } from '../lib/prisma';

export const pedidosRepository = {
    listar() {
        return prisma.pedido.findMany({ orderBy: { id: 'asc' } });
    },

    buscarPorId(id: number) {
        return prisma.pedido.findUnique({ where: { id } });
    },

    criar(data: {
        produtoId: number;
        quantidade: number;
        clienteEmail: string;
        precoUnitario: number;
        total: number;
        status: string;
    }) {
        return prisma.pedido.create({ data });
    }
};