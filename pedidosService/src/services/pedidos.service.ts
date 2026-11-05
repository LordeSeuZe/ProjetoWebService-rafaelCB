import { reservarEstoque } from '../clients/catalogo.client';
import { gerarProximoId, Pedido, pedidos } from '../data/pedidos';
import { AppError } from '../errors/AppError';

export type CriarPedidoInput = {
    produtoId: number;
    quantidade: number;
    clienteEmail: string;
};

//POST criar pedido
export async function criarPedido(input: CriarPedidoInput): Promise<Pedido> {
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

    //2. reservar estoque no catálogo (se falhar, para aqui e não cria pedido)
    const reserva = await reservarEstoque(produtoId, quantidade);

    //3. calcular total com preço confiável do catálogo
    const total = Number((reserva.precoUnitario * quantidade).toFixed(2));

    //4. montar pedido
    const novoPedido: Pedido = {
        id: gerarProximoId(),
        produtoId,
        quantidade,
        precoUnitario: reserva.precoUnitario,
        total,
        clienteEmail,
        status: 'confirmado',
        notificacaoStatus: 'nao_enviada',
        criadoEm: new Date().toISOString()
    };

    //5. salvar somente após reserva confirmada
    pedidos.push(novoPedido);

    return novoPedido;
}

//GET listar pedidos
export function listarPedidos(): Pedido[] {
    return pedidos;
}

//GET :id
export function buscarPedidoPorId(id: number): Pedido {
    const pedido = pedidos.find(p => p.id === id);

    if (!pedido) {
        throw new AppError(
            'Esse pedido nois não vai tá tendo',
            404,
            'PEDIDO_NAO_ENCONTRADO'
        );
    }

    return pedido;
}