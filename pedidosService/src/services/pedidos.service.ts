import { reservarEstoque } from '../clients/catalogo.client';
import { AppError } from '../errors/AppError';
import { pedidosRepository } from '../repositories/pedidos.repository';

export type CriarPedidoInput = {
    produtoId: number;
    quantidade: number;
    clienteEmail: string;
};

//POST criar pedido
export async function criarPedido(input: CriarPedidoInput) {
    const { produtoId, quantidade, clienteEmail } = input;

    //1. validar body
    if (
        typeof produtoId !== 'number' ||
        !Number.isInteger(produtoId) ||
        produtoId <= 0 ||
        typeof quantidade !== 'number' ||
        !Number.isInteger(quantidade) ||
        quantidade <= 0 ||
        typeof clienteEmail !== 'string' ||
        !clienteEmail.includes('@')
    ) {
        throw new AppError(
            'Faz o favo, manda produtoId, quantidade inteira positiva e um clienteEmail válido',
            400,
            'DADOS_INVALIDOS'
        );
    }

    //2. reservar estoque no catálogo (se falhar, para aqui e não grava nada)
    const reserva = await reservarEstoque(produtoId, quantidade);

    //3. calcular total com preço confiável do catálogo
    const precoUnitario = Number(reserva.precoUnitario);
    const total = Number((precoUnitario * quantidade).toFixed(2));

    //4. persistir no banco somente após reserva confirmada
    const pedido = await pedidosRepository.criar({
        produtoId,
        quantidade,
        clienteEmail,
        precoUnitario,
        total,
        status: 'CONFIRMADO'
    });

    return {
        ...pedido,
        precoUnitario: Number(pedido.precoUnitario),
        total: Number(pedido.total)
    };
}

//GET listar pedidos
export async function listarPedidos() {
    const lista = await pedidosRepository.listar();
    return lista.map(p => ({
        ...p,
        precoUnitario: Number(p.precoUnitario),
        total: Number(p.total)
    }));
}

//GET :id
export async function buscarPedidoPorId(id: number) {
    const pedido = await pedidosRepository.buscarPorId(id);

    if (!pedido) {
        throw new AppError(
            'Esse pedido nois não vai tá tendo',
            404,
            'PEDIDO_NAO_ENCONTRADO'
        );
    }

    return {
        ...pedido,
        precoUnitario: Number(pedido.precoUnitario),
        total: Number(pedido.total)
    };
}