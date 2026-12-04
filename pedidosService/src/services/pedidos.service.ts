import { reservarEstoque } from '../clients/catalogo.client';
import { enviarNotificacao } from '../clients/notificacoes.client';
import { AppError } from '../errors/AppError';
import { pedidosRepository } from '../repositories/pedidos.repository';

export type CriarPedidoInput = {
    produtoId: number;
    quantidade: number;
    clienteEmail: string;
};

//POST criar pedido
export async function criarPedido(input: CriarPedidoInput, correlationId: string) {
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

    //2. reservar estoque no catálogo (dependência crítica)
    const reserva = await reservarEstoque(produtoId, quantidade, correlationId);

    console.log(JSON.stringify({
        service: 'pedidos',
        correlationId,
        action: 'reservar_estoque',
        produtoId,
        quantidade,
        status: 'sucesso'
    }));

    //3. calcular total e persistir pedido no pedidos_db
    const precoUnitario = Number(reserva.precoUnitario);
    const total = Number((precoUnitario * quantidade).toFixed(2));

    const pedido = await pedidosRepository.criar({
        produtoId,
        quantidade,
        clienteEmail,
        precoUnitario,
        total,
        status: 'CONFIRMADO'
    });

    //4. tentar notificar (dependência secundária - falha não apaga o pedido)
    let notificacaoStatus: 'enviada' | 'pendente' = 'enviada';

    try {
        const respostaNotif = await enviarNotificacao(
            pedido.id,
            pedido.clienteEmail,
            correlationId
        );

        if (!respostaNotif.ok) {
            notificacaoStatus = 'pendente';
        }
    } catch {
        notificacaoStatus = 'pendente';
    }

    console.log(JSON.stringify({
        service: 'pedidos',
        correlationId,
        action: 'criar_pedido',
        pedidoId: pedido.id,
        notificacaoStatus,
        status: 'sucesso'
    }));

    return {
        ...pedido,
        precoUnitario: Number(pedido.precoUnitario),
        total: Number(pedido.total),
        notificacaoStatus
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