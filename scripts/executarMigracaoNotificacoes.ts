import { executarMigracaoNotificacoesCli } from "./migrarNotificacoesOrganizacoes";

executarMigracaoNotificacoesCli().catch(() => {
  // Não imprimir erros completos de autenticação nem conteúdo de credenciais.
  console.error(
    "Migracao nao concluida. Informe --ambiente=emulador|producao e --projeto=ID; confira a credencial e o acesso ao Firestore. Sem --executar, apenas consulta. Corrija e rode novamente; documentos existentes serao preservados.",
  );
  process.exitCode = 1;
});
