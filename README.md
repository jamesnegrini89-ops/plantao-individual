# Plantão 2.0

[Abrir Plantão](https://jamesnegrini89-ops.github.io/plantao-individual/) · Aplicativo independente, sem vínculo oficial e sem conta de usuário.

## Uso

Abra no Chrome ou Edge. Em **Importar PDF**, escolha uma ordem de serviço. O aplicativo tenta extrair número, nome, vigência e finalidade. Para digitalizações, usa reconhecimento de texto em português no aparelho. Revise o resultado com o original. O reconhecimento pode errar datas, números e trechos. Também é possível preencher os dados à mão.

Salve a ordem, informe a unidade, preencha a escala e registre apenas as ações realizadas. O histórico usa regras e os campos conferidos. O botão de compartilhar o **aplicativo** copia apenas o endereço público. Os botões de WhatsApp e de cópia do **relatório** levam o conteúdo selecionado para fora do aplicativo por iniciativa do usuário.

## Ativação por link

Quem possui um link especial pode ativar o modelo correspondente no navegador. O fragmento do endereço contém a chave que abre os campos cifrados localmente e é removido da barra ao abrir. O botão de compartilhar o aplicativo distribui somente o endereço básico, sem ativação. O link não inclui o PDF. Se já existir uma ordem com o mesmo número completo, o cadastro existente será mantido.

## Dados e acesso

O site é público. Não coloque ordens, relatórios, credenciais nem dados pessoais no repositório, nas issues ou em páginas públicas. O PDF é lido em memória e não é incluído no backup. O histórico e os campos conferidos ficam no armazenamento local do perfil do navegador, sem sincronização. Os dados locais não são criptografados pelo aplicativo. Quem usa o mesmo perfil pode acessá-los, assim como aplicações hospedadas na mesma origem. Use aparelho e navegador autorizados e não compartilhados. Observe as regras da sua instituição.

A limpeza dos dados do navegador pode apagar o conteúdo. Faça backups em local protegido e use o recurso de importação de dados somente com arquivos confiáveis. O backup contém dados dos relatórios. Use **Instalar Plantão** para instruções e ative o uso offline enquanto estiver conectado.

## Desenvolvimento

Site estático publicado na raiz. Para testar, rode `python -m http.server 8080 --bind 127.0.0.1` e acesse o endereço local. Os testes em `tests` usam dados fictícios. Os arquivos de leitura de documentos ficam em `vendor` com suas licenças. Nenhuma chave ou serviço de IA generativa é necessário.
