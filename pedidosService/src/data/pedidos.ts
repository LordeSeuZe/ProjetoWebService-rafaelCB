export type Pedido = {
    id: number;
    produtoId: number;
    quantidade: number;
    precoUnitario: number;
    total: number;
    clienteEmail: string;
    status: 'confirmado';
    notificacaoStatus: 'nao_enviada';
    criadoEm: string;
};

export const pedidos: Pedido[] = [];

let proximoId = 1;

export function gerarProximoId(): number {
    return proximoId++;
}