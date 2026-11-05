export class AppError extends Error {
    public readonly statusCode: number;
    public readonly codigo: string;

    constructor(mensagem: string, statusCode = 400, codigo = 'ERRO_REQUISICAO') {
        super(mensagem);
        this.statusCode = statusCode;
        this.codigo = codigo;
    }
}