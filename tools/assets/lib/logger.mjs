const LOG_LEVELS = {
    debug: 10,
    info: 20,
    warn: 30,
    error: 40,
};

/**
 * @param {'debug'|'info'|'warn'|'error'} level
 * @param {{ json?: boolean }} [options]
 */
export function createLogger(level = 'info', options = {}) {
    const min = LOG_LEVELS[level] ?? LOG_LEVELS.info;
    const json = Boolean(options.json);

    /** @type {(lvl: 'debug'|'info'|'warn'|'error', msg: string, data?: unknown) => void} */
    const log = (lvl, msg, data) => {
        if (LOG_LEVELS[lvl] < min) return;
        const time = new Date().toISOString();
        if (json) {
            globalThis.console.log(
                JSON.stringify({
                    time,
                    level: lvl,
                    message: msg,
                    data: data ?? null,
                })
            );
            return;
        }

        const head = `[${time}] [${lvl.toUpperCase()}] ${msg}`;
        if (data === undefined) {
            globalThis.console.log(head);
            return;
        }
        globalThis.console.log(head, data);
    };

    return {
        debug: (msg, data) => log('debug', msg, data),
        info: (msg, data) => log('info', msg, data),
        warn: (msg, data) => log('warn', msg, data),
        error: (msg, data) => log('error', msg, data),
    };
}

/** @typedef {ReturnType<typeof createLogger>} Logger */
