const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN ?? '';

let initialized = false;

/**
 * Inicializa o monitoramento de erros (Sentry).
 * Em desenvolvimento, se EXPO_PUBLIC_SENTRY_DSN estiver vazio, apenas registra no console.
 */
export function initMonitoring(): void {
  if (initialized) return;
  initialized = true;

  if (!SENTRY_DSN.trim()) {
    if (__DEV__) {
      console.info(
        '[Monitoring] EXPO_PUBLIC_SENTRY_DSN não configurado; erros serão exibidos apenas no console.'
      );
    }
    return;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Sentry = require('@sentry/react-native');
    Sentry.init({
      dsn: SENTRY_DSN.trim(),
      enableInExpoDevelopment: false,
      tracesSampleRate: 0.2,
    });
  } catch {
    console.info(
      '[Monitoring] @sentry/react-native não instalado; seguindo com log local.'
    );
  }
}

export function captureAppError(error: unknown, context?: string): void {
  if (!SENTRY_DSN.trim()) {
    console.error(`[Monitoring${context ? `:${context}` : ''}]`, error);
    return;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Sentry = require('@sentry/react-native');
    Sentry.captureException(error, context ? { tags: { context } } : undefined);
  } catch {
    console.error(`[Monitoring${context ? `:${context}` : ''}]`, error);
  }
}
