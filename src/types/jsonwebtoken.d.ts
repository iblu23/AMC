declare module 'jsonwebtoken' {
    export interface SignOptions {
        expiresIn?: string | number;
    }

    export type JwtPayload = Record<string, unknown>;

    export function sign(
        payload: string | object | Buffer,
        secretOrPrivateKey: string,
        options?: SignOptions
    ): string;

    export function verify(token: string, secretOrPublicKey: string): JwtPayload;
}
