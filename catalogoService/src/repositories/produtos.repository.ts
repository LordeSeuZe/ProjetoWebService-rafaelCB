import { prisma } from '../lib/prisma';

export const produtosRepository = {
    listar() {
        return prisma.produto.findMany({ orderBy: { id: 'asc' } });
    },

    buscarPorId(id: number) {
        return prisma.produto.findUnique({ where: { id } });
    },

    criar(data: { nome: string; preco: number; estoque: number }) {
        return prisma.produto.create({ data });
    },

    reservarEstoque(id: number, quantidade: number) {
        return prisma.produto.update({
            where: { id },
            data: {
                estoque: {
                    decrement: quantidade
                }
            }
        });
    }
};