const isProd = process.env.NODE_ENV === 'production';

export default {
    plugins: {
        tailwindcss: {},
        autoprefixer: {},
        ...(isProd
            ? {
                  cssnano: {
                      preset: [
                          'default',
                          {
                              discardComments: { removeAll: true },
                              normalizeWhitespace: true,
                              mergeRules: true,
                              discardDuplicates: true,
                              discardEmpty: true,
                              minifyFontValues: true,
                              minifyGradients: true,
                              // Preserve declaration order — reordering breaks the cascade
                              // in Tailwind layers (base → components → utilities).
                              cssDeclarationSorter: false,
                          },
                      ],
                  },
              }
            : {}),
    },
};
