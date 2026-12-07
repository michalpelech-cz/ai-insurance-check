/**
 * Hlášení chyb serveru do Sentry. Zapne se jen s proměnnou SENTRY_DSN.
 * Posílá se pouze chyba samotná; tělo požadavku (text smlouvy), hlavičky
 * ani adresa uživatele se nepřikládají.
 */
import * as Sentry from "@sentry/node";

const DSN = process.env.SENTRY_DSN;
if (DSN) {
  Sentry.init({
    dsn: DSN,
    // Žádné automatické sledování požadavků ani volání modelu: jen chyby, které nahlásíme sami, a pády procesu.
    defaultIntegrations: false,
    integrations: [Sentry.onUncaughtExceptionIntegration(), Sentry.onUnhandledRejectionIntegration()],
    tracesSampleRate: 0,
    beforeSend(event) {
      delete event.request;
      delete event.user;
      delete event.breadcrumbs;
      return event;
    },
  });
}

export function nahlasChybu(chyba: unknown, cesta: string) {
  if (DSN) Sentry.captureException(chyba, { tags: { cesta } });
}
