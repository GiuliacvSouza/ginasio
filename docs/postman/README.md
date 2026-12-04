# Testar a API com Postman

Importe a [coleção](ginasio.postman_collection.json) e o [ambiente](ginasio.postman_environment.json) no Postman. Selecione o ambiente e execute a coleção completa pela ordem apresentada no Collection Runner. O primeiro pedido gera um marcador novo e descarta os IDs da corrida anterior. O login guarda o JWT temporariamente no ambiente e o logout final remove-o. Se a execução for interrompida, limpe o valor local de `jwt` ou faça logout.

| Variável | Valor |
|---|---|
| `baseUrl` | Origem da API sem `/api/v1` nem barra final. O modelo usa localhost. Para o Render, use `https://ginasio-udl8.onrender.com`. |
| `adminUsername`, `adminPassword` | Conta ADMIN autorizada de teste. Preencha apenas valores locais. |
| `allowWrites` | `false` por omissão. Use `true` para correr toda a sequência de negócio num ambiente autorizado. |
| `fixturePassword` | Palavra-passe exclusiva e temporária do utilizador fictício criado quando as escritas estão ativas. Use 10 caracteres ou mais e no máximo 72 bytes UTF-8. |
| `bootstrapMode` | `skip` num ambiente já inicializado. `new` testa a criação inicial (201). `completed` testa 409 com o segredo ainda ativo. |
| `bootstrapSecret` | Preencha localmente apenas nos modos `new` e `completed`. Remova do servidor após o bootstrap. |

O modo só de leitura também autentica e executa logout para a conta de teste. Os pedidos dependentes de IDs gerados e as mutações de negócio são saltados com `allowWrites=false`. Com escritas ativas, a coleção cria apenas fixtures `postman-…` com endereços `example.test` e elimina apenas o utilizador, o lead e o cliente descartável que criou. O cliente principal e as faturas local e simulada desse cliente ficam disponíveis para inspeção.

Confirme `EMAIL_ENABLED=false` e Vendus mock no ambiente de execução. A coleção verifica o modo e o bloqueio fiscal antes das chamadas Vendus que alteram estado. A prova de 501 chama a via fiscal bloqueada depois dessa confirmação. Também valida a repetição da simulação, um email de lead duplicado e a rejeição do JWT após logout.

Para executar em linha de comandos, use Newman 6.2.3. Carregue o ficheiro de ambiente pelo caminho privado onde preencheu os valores locais, ou injete-os a partir das variáveis de ambiente do terminal. Mantenha esse ficheiro fora do repositório, evite exportar um ambiente preenchido e não use relatórios que imprimam cabeçalhos ou corpos com os segredos.

```bash
npx --yes --package=newman@6.2.3 newman run docs/postman/ginasio.postman_collection.json \
  -e "$POSTMAN_ENV_PRIVATE" --timeout-request 15000 --reporter-cli-no-console --bail
```

O perfil de acesso, os DTOs e os códigos esperados estão no [guia Mendix](../INTEGRACAO_MENDIX.md) e no [OpenAPI](../openapi.yaml).
