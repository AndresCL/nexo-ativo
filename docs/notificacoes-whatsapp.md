# Notificações de formulários e agendamentos

## Estado da implementação

**Publicação final — 01/12/2026:** concluída após autorização “ok, finaliza tudo”. Atualizadas somente `registrarAgendamentoVisitante` e `registrarSolicitacaoVisitante`, ambas confirmadas `ACTIVE`; depois publicado o App Hosting `build-2026-12-01-003`, confirmado `SUCCEEDED`. Inclui logo publicada do cliente na confirmação da Agenda, preferência independente de confirmação ao visitante, retorno idempotente fiel ao registro de envio, textos/cabeçalho da Central e botão “?” abrindo diretamente o manual. Três tutoriais novos publicados; guias anteriores atualizados. 101 testes selecionados, tipos e build de produção passaram; lint sem erros e com três avisos preexistentes. Checagem de tipos repetida após o build para evitar concorrência na geração de `.next/types`. Saúde operacional, três manuais HTTP 200, rotas de Central/solicitação/agendamento exigindo login e webhook sem verificação recusado com 403. Comparação antes/depois confirmou configurações dos nove clientes preservadas: apenas Sua Empresa com formulários WhatsApp ativos; Agenda WhatsApp desligada em todos. Nenhuma submissão ou mensagem de teste adicional neste deploy. Sem alteração de regras, App Check, migração ou ativação de outros clientes.

**Estado atual — 01/12/2026:** ativação contínua autorizada pelo usuário e concluída exclusivamente para Sua Empresa (`sua-empresa`, organização `B0si4eYdBvUi8dN9WYlT`), com o único destinatário confirmado, final `2157`. As outras oito organizações permanecem com o canal desativado. Cotas do piloto: 10 tentativas/hora, 50/dia e 500/mês, sem zerar o consumo do teste. Não havia avisos pendentes ao ativar. `despacharNotificacaoWhatsapp` e `retomarNotificacoesWhatsapp` foram novamente publicados e consultados na nuvem: ambos `ACTIVE` com `WHATSAPP_ENVIOS_HABILITADOS=true`. Nenhuma nova mensagem foi disparada para validar esta ativação; o teste integrado real anterior está preservado abaixo.

Implementação iniciada em 30/11/2026 e publicada em produção em 01/12/2026, sem App Check e com `WHATSAPP_ENVIOS_HABILITADOS=false`. Regras do Firestore, índices e as 26 funções foram publicados; os dois índices da fila estão `READY`. O App Hosting concluiu o rollout `build-2026-12-01-001` com estado `SUCCEEDED`. Nenhuma mensagem foi enviada neste deploy.

Validação após publicação: início e login responderam HTTP 200; Central e link de solicitação redirecionaram visitantes sem sessão ao login (redirecionamento em streaming do Next.js); função de saúde retornou `operacional`; webhook sem verificação foi recusado com HTTP 403. A publicação do app na Meta foi confirmada posteriormente, e o teste integrado está descrito abaixo. E-mail não foi enviado nem teve sua entrega validada nesse teste.

Callback configurado em 01/12/2026 após confirmação do usuário: app `4685880308353470` (Nexo Ativo Notificações), tópico `whatsapp_business_account`, campo `messages`, URL `https://southamerica-east1-nexo-ativo.cloudfunctions.net/webhookWhatsapp`. A Meta executou a verificação do endpoint (`verification_skipped=false`); a consulta posterior confirmou callback, assinatura da conta `3770618506579378` e publicação do app (`published=true`). O app Asistente foi preservado.

### Teste integrado real — 01/12/2026

- Cliente piloto escolhido pelo usuário: Sua Empresa (`B0si4eYdBvUi8dN9WYlT`, slug `sua-empresa`). Destinatário único confirmado pelo usuário, final `2157`. As outras oito organizações permaneceram desativadas para WhatsApp.
- Preparação auditada e transacional: cota do piloto temporariamente reduzida a uma tentativa por hora/dia/mês, sem alterar e-mails, sem suspensões ativas e com fila inicialmente vazia. Ativadas temporariamente apenas as duas funções de envio.
- Formulário público percorrido no Chrome em contexto temporário, sem login: opções de teste, etapa Dados para retorno e nome `Teste técnico Nexo Ativo`, sem e-mail. Backend respondeu HTTP 200, registrando nova solicitação às `2026-12-01T09:57:12.543Z`, sem envio de e-mail.
- Fila confirmou uma tentativa e estado `lida`, atualizado às `2026-12-01T09:57:39.696Z`; mensagem identificada pelo provedor. Usuário confirmou que o botão abriu a solicitação correta no painel. Registro do teste preservado, token `84e8a51e-be0e-4e8c-bf2f-43340d4507fa`; o token localiza o registro, mas exige autenticação e autorização.
- Encerramento do teste: canal do piloto desativado, destinatário autorizado preservado e cotas anteriores restauradas (10/hora, 50/dia, 500/mês), sem zerar contadores. Ambas as funções voltaram a `ACTIVE` com `WHATSAPP_ENVIOS_HABILITADOS=false`, confirmado após deploy. Posteriormente, o usuário autorizou a ativação contínua somente de Sua Empresa; consultar o estado atual no início deste documento.

O template `nexo_nova_solicitacao` (`1859521625076418`, `pt_BR`) foi consultado na Meta e retornou `APPROVED`, categoria `UTILITY`.
O envio manual anterior pelo MCP não substitui o teste integrado após implantação.

App Check foi descartado por decisão do usuário em 30/11/2026. O código, o transporte específico, a interface de controle, os testes e as variáveis de implantação desse recurso foram removidos. Os formulários usam novamente o SDK callable habitual, sem atestação. Permanecem os limites de submissão, validações, honeypot, cotas de WhatsApp, auditoria e suspensão de notificações por abuso.

Limpeza de nuvem concluída: excluída a chave reCAPTCHA criada neste trabalho, desativada a API `recaptchaenterprise.googleapis.com` após confirmar ausência de outras chaves e removido somente o vínculo `roles/firebaseappcheck.tokenVerifier` adicionado à conta de execução da função. Não restaram tokens de depuração deste teste. A API do App Check recusou esvaziar `siteKey` e não expõe exclusão desse registro: permaneceu a referência inativa à chave já excluída. A API Firebase App Check, que já estava habilitada antes deste trabalho, foi preservada. Nenhum site, função ou regra foi publicado nessa limpeza.

Os quatro segredos de notificações permanecem no Secret Manager. `WHATSAPP_VERIFY_TOKEN` e `SUBMISSOES_HASH_SECRET` foram gerados com valores aleatórios, sem gravação em arquivos locais ou exposição em logs.

`WHATSAPP_ACCESS_TOKEN` foi cadastrado pelo responsável e validado em 30/11/2026, usando o valor apenas em memória: uma versão ativa, permissões `whatsapp_business_management` e `whatsapp_business_messaging` concedidas, leitura do número correto e do template `APPROVED/UTILITY` bem-sucedidas. Nenhum envio foi realizado. A ausência de `business_management` não impediu essas operações. A consulta direta ao perfil retornou ausência de `profile_picture_url` nesse momento.

`WHATSAPP_APP_SECRET` também foi cadastrado pelo responsável e validado por requisição assinada com `appsecret_proof`, confirmando correspondência com o token do número correto. Nenhuma mensagem foi enviada nessa validação. O token temporário do teste não substitui o token de usuário do sistema do backend. Cadastrar credenciais diretamente no Secret Manager, via entrada interativa no terminal, sem colar valores em conversas:

```bash
firebase functions:secrets:set WHATSAPP_ACCESS_TOKEN --project nexo-ativo
firebase functions:secrets:set WHATSAPP_APP_SECRET --project nexo-ativo
```

O segundo valor é o App Secret do app Nexo Ativo Notificações em Meta for Developers → Configurações do app → Básico; não é o PIN do telefone nem o segredo do app Asistente.

## Fluxo

O gatilho é explícito: apenas uma etapa do modelo **Dados para retorno** percorrida pelo visitante pode gerar o contato da solicitação. O registro e os avisos acontecem ao concluir o percurso, com contato válido e canais habilitados na Central, sujeitos às cotas. O modelo é identificado por `tipoEtapa: coleta_contato` (legado) ou `tipoEtapa: etapa_livre` com `modeloOrigem: coleta_contato`. Título e aparência não alteram essa regra.

Campos avulsos, inclusive com tipo telefone/e-mail, rótulos como Nome/WhatsApp ou finalidades de contato em outros modelos, não acionam o registro. Etapas comuns podem ser publicadas sem Dados para retorno e finalizam sem criar solicitação nem alerta. O editor indica quais etapas geram solicitações; a validação do backend também recusa registro público em fluxos sem esse modelo. A presença do modelo em um ramo não faz outro ramo gerar solicitação: o executor considera somente o caminho percorrido.

Antes do deploy, revisar experiências antigas que dependiam da inferência de campos avulsos e adicionar o modelo explicitamente quando precisarem registrar leads. Etapas antigas do tipo `coleta_contato` continuam reconhecidas. Esta alteração não modifica os fluxos já publicados até o deploy/publicação correspondente.

Validação desta regra: 63 testes relacionados passaram, incluindo modelo editável, tipo legado, campos avulsos sem registro, ramo não percorrido e recusa no backend de fluxos sem o modelo. Tipos passaram. Os dois testes de `MicrofluxosInterativos.test.tsx` falham também em uma cópia isolada da versão-base HEAD, pelos mesmos motivos (seletor antigo do executor e ausência do contexto do router); não foram alterados neste incremento.

1. O formulário grava a solicitação, um identificador UUID aleatório para o link e uma notificação por destinatário na mesma transação.
2. O worker confere novamente a organização, a configuração do canal e se o destinatário continua autorizado.
3. Confere o template na Meta; somente `APPROVED` e `UTILITY` podem ser enviados.
4. Envia nome da organização, rótulo do formulário, protocolo opaco e um botão para `/painel/solicitacoes/{token}`.
5. O acesso pelo botão exige sessão e permissão na organização, mesmo conhecendo o token. Sem sessão, o destino é preservado no login por senha ou Google e na confirmação de e-mail.
6. O webhook valida a assinatura HMAC do corpo original e registra somente metadados de entrega.

A Central está em `/painel/notificacoes`. Apenas proprietário, administrador e fundador podem salvar preferências.
Os e-mails atuais continuam em `organizacoes/{id}/configuracoes/email`; o WhatsApp usa `configuracoes/whatsapp`.
Cada organização pode configurar somente um destinatário de WhatsApp. A validação é compartilhada entre salvamento, criação da fila e envio; configurações antigas com vários números são recusadas e precisam ser salvas com apenas um número.
O alerta da equipe por e-mail também aceita somente um destinatário por organização, na interface, na API e nas regras de escrita direta. Os processadores de Solicitações e Agenda validam a configuração antes de usá-la; configurações antigas inválidas ou com vários e-mails precisam ser corrigidas, sem escolher um endereço automaticamente. Reply-To e e-mail do visitante têm finalidades próprias e não são destinatários adicionais do alerta da equipe.
O e-mail de login não preenche os destinatários automaticamente. Os contatos públicos e o telefone do lead não são usados como destinatários.
Solicitações contém o atalho para a Central; Visão geral e onboarding indicam a ausência de canais configurados.

## Ativação no Firebase existente

### Organizações que já existem

O comando `npm run migrar:notificacoes` prepara os documentos novos sem alterar assinatura, cobrança, publicação, membros ou configurações já salvas. Por padrão é uma consulta sem escrita. Exemplo:

```bash
npm run migrar:notificacoes -- --ambiente=producao --projeto=nexo-ativo --credencial=CAMINHO_CREDENCIAL
```

O relatório mostra a situação declarada da assinatura, documentos ausentes e pendências manuais, sem imprimir e-mails, telefones ou credenciais. Situação ativa ou plano Pro não são prova de pagamento: conferir contrato/cobrança ou cortesia autorizada separadamente. O comando não altera nem comprova o estado financeiro.

Depois de revisar o relatório, a mesma chamada com `--executar` cria somente documentos ausentes em uma única transação para todas as organizações selecionadas e a política global, com rechecagem de existência e auditoria. Configuração existente inválida, organização removida ou falha cancela o conjunto inteiro, sem gravação parcial. O plano tem teto de 400 candidatos; bases maiores exigem seleção por organização. Pode ser repetida sem sobrescrever dados existentes. `--organizacao=ID` restringe o processamento das organizações; a política/suspensão global continua sendo conferida na mesma chamada. Para emulador, usar `--ambiente=emulador --projeto=demo-fluxo`; não misturar credenciais e variáveis de emulador com produção.

São criados, quando ausentes: e-mail desativado sem destinatário, WhatsApp desativado sem número/consentimento e cotas padrão por organização e globais. A migração não cria nem altera suspensões. Assim, ela não pausa um canal existente: uma configuração ausente permanece efetivamente desativada, e as cotas materializadas são iguais aos padrões já usados pelo backend. Configurações existentes, limites e suspensões são preservados. Documentos malformados são sinalizados na simulação e impedem a execução, sem escolher sozinho um destinatário.

E-mails já configurados permanecem como estavam. Ninguém é ativado automaticamente por estar pago, em avaliação ou cortesia. Antes de liberar cada organização: conferir elegibilidade comercial, confirmar os destinatários de notificação e o consentimento do responsável, revisar os limites, e conferir se há suspensões globais ou da organização que precisem de revisão no painel fundador. Não copiar e-mail de login ou WhatsApp público para os alertas por suposição.

A migração não cria fila nem envia avisos retroativos. Solicitações antigas continuam acessíveis no painel; UUIDs dos links novos são criados nas novas submissões. Segredos, regras, índices e webhook exigem as etapas de implantação abaixo e não são configurados por este script.

Consulta de produção em 30/11/2026, somente leitura, projeto `nexo-ativo`: 9 organizações, 9 sem configuração de WhatsApp, 7 sem configuração de e-mail e nenhuma com os novos documentos de política/suspensão. Após a revisão de segurança, o plano de preenchimento contém 26 documentos ausentes (1 política global, 9 políticas por organização, 9 de WhatsApp e 7 de e-mail); o plano anterior de 36 documentos foi substituído para não criar suspensões que alterariam o comportamento existente. Os dois documentos existentes de e-mail são preservados. Os limites padrão do backend continuam aplicáveis mesmo sem documentos explícitos de política.

Duas organizações estão marcadas `pro/ativa/gateway` (Cardim e Castro e Garage88), duas `avaliacao_inicial/ativa/cortesia` e cinco têm origem não informada. A conferência financeira não foi executada. Ausência de origem não deve ser convertida automaticamente em inadimplência, cortesia ou assinatura paga. Nenhuma gravação de migração foi feita nessa consulta. O migrador passou em 9 testes de simulação sem escrita, idempotência, concorrência, validação de argumentos, falha total e preservação de configurações existentes, além da checagem de tipos do script. Mais 2 testes com Firestore real no projeto isolado `demo-fluxo-migracao-regras` validaram aplicação/reexecução e cancelamento integral em caso de configuração inválida.

Execução posterior autorizada em 30/11/2026: aplicada a versão revisada da migração em `nexo-ativo`, com retorno `documentosCriados: 26`, `atomicidade: TODOS_OU_NENHUM`. Foram preenchidas as lacunas acima, preservados os documentos existentes e não foram criadas suspensões, filas ou mensagens. Novos documentos de e-mail e todos os documentos novos de WhatsApp iniciam desativados, sem destinatário.

Manter Firebase App Hosting e Cloud Functions; esta mudança não cria hospedagem no Sites.
Usar o projeto de produção correto em cada comando (`--project PROJETO`), pois o checkout não contém `.firebaserc`.

Configurar os segredos com entrada interativa, sem colocá-los em arquivos versionados, argumentos ou conversas:

```bash
firebase functions:secrets:set WHATSAPP_ACCESS_TOKEN --project PROJETO
firebase functions:secrets:set WHATSAPP_APP_SECRET --project PROJETO
firebase functions:secrets:set WHATSAPP_VERIFY_TOKEN --project PROJETO
```

- `WHATSAPP_ACCESS_TOKEN`: token do usuário do sistema com acesso ao app e à conta WhatsApp da plataforma.
- `WHATSAPP_APP_SECRET`: segredo do app **Nexo Ativo Notificações**, não do app Asistente.
- `WHATSAPP_VERIFY_TOKEN`: valor aleatório exclusivo para a verificação GET do webhook.

Gerar o token na página de usuários do sistema do portfólio Contreras Guimarães Informática LTDA.
Referência: https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started#step-5-create-a-system-user-and-generate-a-permanent-access-token

Parâmetros das funções:

| Nome | Padrão |
| --- | --- |
| `WHATSAPP_ENVIOS_HABILITADOS` | `false` |
| `WHATSAPP_PHONE_NUMBER_ID` | `859555860583707` |
| `WHATSAPP_GRAPH_VERSION` | `v27.0` |
| `WHATSAPP_TEMPLATE_ID` | `1859521625076418` |

Publicar regras, índices, App Hosting e funções no projeto Firebase existente. Esperar a criação dos índices antes de consultar o histórico ou a rotina de reenvio.
Usar a URL HTTPS de `webhookWhatsapp` retornada pelo deploy na configuração do app Meta e o mesmo verify token do segredo.
O endpoint responde ao desafio GET e valida `X-Hub-Signature-256` no POST.
Assinar o campo `messages`, manter a assinatura da conta no novo app e concluir a publicação do app na Meta.
Não modificar o callback nem a assinatura do app **Asistente**.
Definir `WHATSAPP_ENVIOS_HABILITADOS=true` somente após essas etapas e após escolher os destinatários autorizados de uma organização para o teste integrado.
Essa chave é global; cada organização também precisa ativar seu próprio canal na Central.

O App Hosting precisa conseguir acessar as coleções privadas com a conta de serviço usada pelo backend existente.
Os segredos de envio são usados pelas Cloud Functions, sem variáveis `NEXT_PUBLIC_*`.

## Privacidade e limites operacionais

- Não enviar nome, telefone, e-mail, mensagens ou respostas do lead ao WhatsApp.
- Não incluir o identificador legado da solicitação na URL ou no protocolo: ele pode conter telefone.
- Por padrão, usar o rótulo **Formulário da vitrine**. A equipe pode optar pelo título publicado na Central, após conferir que os títulos não revelam informações sensíveis. O texto enviado pelo navegador do visitante nunca é usado como título do aviso.
- O cabeçalho limita o nome da empresa a 36 caracteres e o rótulo a 100 caracteres, com limpeza de quebras de linha.
- Nunca armazenar o payload bruto do webhook. Guardar somente identificador da mensagem, estado, código de erro e timestamp.
- O histórico operacional e os eventos de entrega são removidos após 30 dias pela rotina agendada. Os links privados acompanham a vida das solicitações e são removidos junto à organização na exclusão de conta.
- A confirmação dos destinatários pela equipe é um registro operacional de autorização, não uma conclusão sobre a base legal de todo o tratamento de dados do visitante.
- Confirmar finalidade, transparência e retenção aplicáveis nos avisos e contratos do serviço antes do lançamento.

## Tentativas e confirmação

A fila tem uma reserva transacional por item. Duplicação de evento do Firestore ou repetição da submissão não cria um segundo envio para o mesmo lead/destinatário.
Rejeições HTTP 429 e falhas na consulta do template admitem novas tentativas com espera crescente; a rotina roda a cada cinco minutos, com até 12 tentativas e validade de 24 horas para o aviso.
Timeout ou erro 5xx após o POST tem resultado incerto. Como `/messages` não oferece chave de idempotência, o worker não repete automaticamente esse envio. Uma interrupção após reservar o item também vira `incerto` após o prazo da reserva.
Isso prioriza evitar duplicação; não promete entrega exatamente uma vez em falhas ambíguas. A Central distingue pendente, processando, aceita, enviada, entregue, lida, falhou, incerto e cancelada.
O webhook não deve regredir um aviso lido/entregue com um evento antigo. Eventos de outros apps não são considerados prova de entrega deste aviso.
Sem webhook, uma resposta bem-sucedida da API significa apenas **aceita pela Meta**.

Emuladores nunca despacham WhatsApp real, mesmo com segredos presentes. Testes de provedor usam `fetch` injetado e falso.

## Validação e pendências de lançamento

### Proteção financeira e contra abuso

Antes de cada tentativa de envio, uma transação reserva simultaneamente as cotas da organização e da plataforma. Não há caminho sem cota, inclusive em reenvios. Falhas de leitura/configuração bloqueiam o envio. As cotas são conservadoras: tentativas rejeitadas, interrompidas ou com resultado incerto não são restituídas.

Padrões iniciais, ajustáveis exclusivamente pelo fundador em `/fundador/notificacoes`:

| Escopo | Por hora | Por dia | Por mês |
| --- | ---: | ---: | ---: |
| WhatsApp por organização | 10 | 50 | 500 |
| WhatsApp global | 100 | 500 | 5.000 |

As janelas são de calendário em UTC, não janelas móveis. Pode haver uma rajada atravessando uma virada de hora; os limites de dia e mês continuam sendo aplicados. São cotas de tentativas, não um teto monetário em reais. Os limites por organização não substituem o global. Zero em qualquer cota bloqueia envios.

Ao esgotar cota ou detectar suspensão, o aviso fica `bloqueada`, sem reenvio automático na próxima janela, e a solicitação permanece no painel. Alertas deduplicados aparecem no painel do fundador quando o consumo cruza 80%, quando a cota é atingida e quando há suspensão automática. Não são alertas por e-mail ou WhatsApp; precisam ser acompanhados no painel. A alteração de limites ou liberação de suspensão exige justificativa e gera auditoria, sem zerar os contadores nem reativar avisos bloqueados.

Submissões de formulários são limitadas transacionalmente por origem global (5/minuto, 30/hora), por organização (30/minuto, 300/hora) e globalmente (300/minuto, 3.000/hora). O limite por origem é definido no escopo global: trocar a organização não o contorna. O backend usa o IP observado pelo servidor, com HMAC e chave secreta, nunca o IP enviado no payload. O identificador é renovado diariamente; não é armazenado IP bruto nesses contadores. Contadores de origem/submissão expiram após dois dias, os de envio após 65 dias e alertas após 90 dias, sujeitos à rotina de limpeza. Logs de infraestrutura/provedor têm suas próprias políticas de retenção.

Excesso de uma origem isolada rejeita novas submissões temporariamente, sem suspender a organização. Excesso agregado por organização ou global rejeita o excesso e suspende também os envios de WhatsApp do escopo para revisão manual. Formulários legítimos já gravados são preservados; chamadas rejeitadas por limite ou antibot não geram solicitação. Nas janelas seguintes o recebimento pode voltar, mas o WhatsApp só volta após revisão da plataforma.

O backend também confere página publicada ativa, identificador público e microfluxo publicado ativo; o honeypot continua como camada adicional. Não há CAPTCHA nem atestação de navegador neste incremento. Limites por origem podem ser contornados por origens distribuídas; as cotas transacionais de saída são a contenção de mensagens.

Infraestrutura publicada em 01/12/2026: quatro segredos vinculados às funções correspondentes, regras/índices, painel e funções em produção. O arquivo `funcoes/.env.nexo-ativo` explicita os parâmetros do WhatsApp e mantém os envios desativados até o teste integrado. O `apphosting.yaml` fornece as variáveis públicas do Firebase para build e runtime, sem depender dos arquivos `.env` excluídos do pacote.

As cotas de mensagens não limitam o custo total de Firestore ou Functions. Configurar também monitoramento de faturamento/alertas no Google Cloud antes do lançamento. O endpoint de agendamentos não foi migrado neste incremento; esta proteção cobre o registro de solicitações de microfluxos que origina a nova fila WhatsApp.

Validação local: testes de formulário → fila → provedor falso → link autorizado; acesso cruzado negado; retorno após login por senha/Google; repetição concorrente; remoção de destinatário; HTTP 429; resultado incerto; assinatura e atualização de entrega; configuração por organização. Também foram executados testes reais de regras no projeto isolado `demo-fluxo-regras` do emulador.

Após as proteções de abuso: 46 testes selecionados de aplicação passaram, além de 9 testes de regras e 1 teste de concorrência com Firestore real no emulador (`demo-fluxo-cotas-regras`). Verificação de tipos e builds Next.js/Functions passaram. Após retirar a atestação, 53 testes selecionados e a verificação de tipos passaram; não houve deploy nesta limpeza.

Antes do lançamento, falta testar em produção com um destinatário autorizado: enviar formulário, confirmar recebimento único, abrir detalhes após login e observar entrega no webhook.
Ainda não existe botão de envio real de teste na Central; usar o formulário de uma organização controlada para essa validação. Não anunciar a integração como ativa apenas por salvar preferências.
O envio de e-mail continua no processador existente; a nova fila durável deste primeiro incremento é exclusiva do WhatsApp. A confirmação de agendamento continua independente da opção de confirmação de formulário.

## Avisos da Agenda — publicados em 01/12/2026

Publicados `registrarAgendamentoVisitante`, `despacharNotificacaoWhatsapp` e `retomarNotificacoesWhatsapp`, além do site/rota/Central. App Hosting: rollout `build-2026-12-01-002`, estado `SUCCEEDED`; três funções `ACTIVE`, envio global preservado como `true` para manter a operação de formulários. A preferência de Agenda permanece desligada nas nove organizações após o teste controlado. Nenhuma mudança de método de login.

Teste real autorizado em Sua Empresa, com confirmação enviada para o e-mail escolhido pelo usuário e aviso direcionado ao seu único WhatsApp autorizado (final 2157). Foi preparada uma Agenda temporária com um horário em 02/12/2026, 09:00–10:00, e um fluxo de teste com `ativoNaHome=false`. A reserva foi feita pelo navegador na interface pública, com dados identificados como teste técnico. Retorno HTTP 200, reserva `AGD-XE7F`, criada em `2026-12-01T14:45:19.609Z`. WhatsApp: uma tentativa, status final `lida`, atualizado em `2026-12-01T14:45:33.379Z`. Usuário confirmou que `Ver agendamento` abriu o registro correto. Token protegido da reserva de teste: `f773cfaa-4b01-4f95-9465-c8f28e3dec4c`.

O e-mail inicial deste teste falhou: o log do Resend informou `The associated domain with your API key is not verified`. A falha não desfez a reserva ou seu WhatsApp. Depois de o usuário informar a verificação do domínio e autorizar continuar, em 01/12/2026 foi retentada somente a confirmação da mesma reserva, pelo processador existente e com idempotência. Usada a versão `1` de `RESEND_API_KEY`, confirmada como a vinculada à função em produção; chave mantida apenas em memória. Resend aceitou o e-mail para o destinatário de teste autorizado, ID `01a23265-ad07-76d3-b299-fe7c95bfd9fb`, consumo registrado `1/500`. Não houve nova reserva, novo WhatsApp, envio para equipe ou alteração de chave/domínio. A chave tem permissão apenas de envio e não permite consultar status dos domínios; o aceite do teste comprova o envio pelo remetente/chave atuais, não a entrega na caixa de entrada, ainda dependente de confirmação do usuário.

Ao encerrar, removidos somente a configuração de disponibilidade e o fluxo temporários; reserva, link e histórico preservados. `notificarAgendamentos=false` no piloto, formulários de Sua Empresa continuam ativos, outras organizações continuam desligadas, cotas/consumo/e-mails preservados. Consulta final confirmou ausência dos recursos temporários e zero organizações com Agenda WhatsApp ativa. Ativação contínua deve ser escolhida por cliente na Central após conferir destinatário autorizado e Agenda real configurada.

- Preferência independente `notificarAgendamentos` na mesma configuração WhatsApp da Central. Ausência do campo equivale a desligado; não há ativação nem migração automática dos clientes existentes. Formulários continuam usando `habilitado`; Agenda pode ser ativada sem ativar os formulários, exigindo o mesmo único número autorizado.
- A criação da reserva confirmada grava aviso e link em uma única transação, somente quando os avisos de Agenda estiverem habilitados. Repetição idempotente e conflito de horário não criam avisos extras. Falha do e-mail não desfaz a reserva nem sua fila WhatsApp.
- Fila comum com `tipo: agendamento`, vínculo `agendamentoId`, mesmas cotas globais/por organização, suspensão, tentativas, retenção e tratamento de resultado incerto. Revalidação do canal/destinatário no envio; reserva cancelada antes do processamento não gera aviso.
- Aviso contém empresa, data e horário civil da reserva no horário da empresa, sem nome, telefone, e-mail, observações ou serviço do visitante. O template é distinto do de formulários; seu ID precisa estar configurado e corresponder a `nexo_novo_agendamento`, `pt_BR`, `APPROVED/UTILITY`.
- CTA único `Ver agendamento`, destino `https://nexoativo.com.br/painel/agendamentos/{{1}}`. UUID opaco em `linksAgendamentos` não concede acesso: sessão verificada, vínculo ativo/autorização na organização e correspondência com o token da reserva são exigidos. Índice privado negado pelo cliente nas regras atuais. Links entram na exclusão da organização.
- O callable da Agenda passa a usar o mesmo HMAC de origem e limitador transacional de submissões dos formulários, além da validação de slot/página/organização e honeypot existentes. Sem App Check.
- Histórico da Central distingue formulário e agendamento. Não foram implementados lembretes, cancelamentos ou remarcações por WhatsApp.

Template `nexo_novo_agendamento`: cabeçalho `Novo agendamento — {{empresa}}`; corpo `Um novo agendamento foi confirmado.\n\nData: {{data}}\nHorário da empresa: {{horario}}\n\nConsulte os detalhes no painel do Nexo Ativo.`; um botão URL `Ver agendamento`. Exemplos fictícios. Biblioteca consultada por `agendamento` e `appointment` em pt_BR trouxe modelos direcionados ao visitante, nenhum dos retornados pré-aprovado. Após confirmação explícita do usuário, criado na Meta em 01/12/2026 com ID `2795563080841934`, inicialmente `PENDING`; consulta posterior retornou `APPROVED`, categoria `UTILITY`, idioma `pt_BR`, parâmetros `NAMED` e URL corretos. ID publicado nas funções. Categoria/estado/nome/idioma são revalidados pelo adaptador antes de cada envio de Agenda. Acompanhar em `https://business.facebook.com/wa/manage/message-templates/?waba_id=3770618506579378&business_id=1279849270855112`.

Ordem de publicação executada: template aprovado e ID em `WHATSAPP_TEMPLATE_AGENDAMENTO_ID`; primeiro as três funções com suporte ao novo campo (Agenda com `SUBMISSOES_HASH_SECRET`), depois site/rota/Central, por último teste autorizado. A ordem evita que funções antigas rejeitem a configuração contendo o novo campo. Reservas anteriores não geram avisos retroativos.

Validação local: 83 testes de aplicação e 13 de regras/cotas/migração no emulador passaram; tipos e builds Next.js/Functions passaram. Lint sem erros, com três avisos preexistentes. Nenhuma mudança de método de login neste incremento.

Correção posterior (01/12/2026, publicada em `build-2026-12-01-003` e nas funções): a confirmação de agendamento enviada ao visitante usa a logo HTTPS da identidade publicada do próprio cliente (`paginasPublicadas/{organizacaoId}.identidade.urlLogotipoOpcional`). Sem logo válida, mostra o nome da empresa no cabeçalho, sem substituir pela imagem do Nexo. O remetente técnico permanece o mesmo. Validados inicialmente 26 testes, tipos, lint dos arquivos alterados e build das funções.

Preferência local posterior (01/12/2026): Central de Notificações → Confirmação ao visitante → “Enviar e-mail de confirmação ao visitante ao concluir um agendamento”. Campo `configuracoes/email.enviarConfirmacaoAgendamentoVisitante`, independente da confirmação de formulários e dos alertas à equipe. `false` impede o envio ao visitante e seu consumo de cota; reserva e aviso à equipe continuam seguindo seus próprios controles. Campo ausente preserva o envio atual (ligado), sem migração de clientes. A tela pública não trata a desativação como erro; repetição idempotente consulta o histórico de consumo para informar corretamente se houve confirmação. Sem novos canais WhatsApp ao visitante. Antes de publicar a interface, atualizar as funções leitoras da configuração estrita de e-mail (Agenda e solicitações); versões antigas não reconhecem o novo campo. Alterações publicadas na publicação final descrita no início deste documento.


Correção operacional publicada posteriormente em 01/12/2026 (`build-2026-12-01-004`): validação de origem compatível com o proxy do App Hosting nas rotas de Notificações/controle do fundador e erros da Central por toast. Confirmado em produção que a origem pública passa para autenticação e que origens ausentes/externas continuam bloqueadas; sem sessão não há gravação. 19 testes, tipos, lint dos arquivos alterados e build aprovados.
