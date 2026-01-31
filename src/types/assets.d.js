declare module '*.png' {
    const value;
    export default value;
}

declare module '*.jpg' {
    const value;
    export default value;
}

): Record<string, string>;
    glob(
        pattern,
        options?: {
            eager?;
            import?;
       )}
    ): Record<string, unknown>;
}
