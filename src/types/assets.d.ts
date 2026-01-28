declare module '*.png' {
    const value: string;
    export default value;
}

declare module '*.jpg' {
    const value: string;
    export default value;
}

interface ImportMeta {
    glob(
        pattern: string,
        options: {
            eager: true;
            import: 'default';
        }
    ): Record<string, string>;
    glob(
        pattern: string,
        options?: {
            eager?: boolean;
            import?: string;
        }
    ): Record<string, unknown>;
}
