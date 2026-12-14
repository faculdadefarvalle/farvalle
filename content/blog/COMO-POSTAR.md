# Blog da Farvalle — como postar

O blog fica em **/blog** (www.farvalle.edu.br/blog). Os posts são arquivos nesta pasta; não há painel nem senha.
O responsável manda o texto e as fotos pelo chat do Claude, e o Claude publica.

## Passo a passo (Claude)

1. Slug: título em minúsculas, sem acento, com hífens (ex.: `semana-de-enfermagem-2027`).
2. Criar `content/blog/<slug>.md` a partir de `_modelo.md` (frontmatter em português: titulo, resumo, data, categoria, autor, capa, capa_alt, capa_posicao, tags, rascunho).
3. Fotos em `public/blog/<slug>/` — `capa.jpg` + `foto-1.jpg`, `foto-2.jpg`…; JPG qualidade ~85, largura ≥ 1800 px (4K), **nunca esticar** (só recortar na proporção); checar se nenhuma cabeça fica cortada no card (ajustar `capa_posicao`).
4. Publicar direto: subir os arquivos na branch `main` do GitHub (faculdadefarvalle/farvalle) → a Vercel põe no ar em ~1 min.
   Com revisão antes: subir com `rascunho: true` numa branch de prévia, mostrar, depois tirar o rascunho na `main`.
5. Conferir no ar: /blog, o post, a home (3 mais recentes) e /blog/rss.xml.

## Aprovação (duas etapas, com WhatsApp)

1. Todo post novo sobe com `rascunho: true` (etapa `aprovacao: nexus`) e data marcada.
2. **Nexus** aprova no painel **/blog/aprovar/<chave>** (chave em `BLOG_APROVACAO_CHAVE`, só na Vercel). Ao aprovar, a etapa vira `aprovacao: farvalle` e aparece o botão **Enviar pro diretor no WhatsApp** (mensagem pronta com o link do post).
3. **Diretor** abre o link individual (`/blog/aprovar/post/<slug>?s=<assinatura>`; a assinatura vale só para aquele post) e toca em **Aprovar** → o rascunho sai e o post entra no ar sozinho na data (se a data já passou, entra na hora).
4. **Pedir ajuste no texto** ou **Trocar a foto**: o pedido fica gravado em `ajuste:` no post, ele volta para a etapa da Nexus e aparece o botão **Avisar a Nexus no WhatsApp**.
5. **🖼️ Fotos e galeria** (Nexus a qualquer momento; diretor na etapa dele): **Trocar a capa** e **+ Adicionar fotos** (até 12) — a foto é reduzida no aparelho (máx. 2400 px, JPEG) e gravada em `public/blog/<slug>/`; a galeria entra **no meio** (antes do subtítulo central, ou depois do parágrafo do meio) ou **no fim** do texto (`galeria:` e `galeria_posicao:` no cabeçalho).
6. No painel: **Aprovar no lugar dele**, **Trazer de volta** e **Desfazer aprovação**.

Variáveis na Vercel: `BLOG_APROVACAO_CHAVE`, `GITHUB_BLOG_TOKEN` (token só deste repositório, Contents: read/write), `BLOG_WHATSAPP_NEXUS`, `BLOG_WHATSAPP_RESPONSAVEL`, `BLOG_RESPONSAVEL_NOME`. Números de telefone nunca no código (o repositório é público). Páginas `noindex` e fora do robots/sitemap.

### Galeria escrita à mão

```yaml
galeria: ["/blog/<slug>/foto-1.jpg", "/blog/<slug>/foto-2.jpg"]
galeria_posicao: meio   # ou fim
```

## SEO (todo post)

- `seo_titulo` (até ~50 caracteres) e `seo_descricao` (140 a 155) com a palavra-chave principal; `tags` = palavras-chave.
- Palavra-chave no título, no primeiro parágrafo e em um subtítulo; 2 ou mais links internos (curso e /matricular); `capa_alt` descrevendo a foto.
- `faq` quando fizer sentido: vira seção "Perguntas frequentes" e dados estruturados FAQPage.
- O site gera sozinho: canonical, Open Graph/Twitter, BlogPosting + BreadcrumbList, sitemap e RSS.

## Regras do conteúdo

- Fotos de pessoas: só alunos/professores reais da Farvalle; cada aluno nas peças do próprio curso.
- `data` futura agenda o post (entra sozinho no ar em até 10 min depois do horário).
- Categoria nova é criada automaticamente (vira filtro em /blog/categoria/<nome>).
- Matérias antigas do Prismic continuam aparecendo (categoria "Notícias"); um arquivo com o mesmo slug substitui a do Prismic.
- Endereços antigos /noticias e /posts/<slug> redirecionam para /blog.


## Atraso na aprovação (datas)

- Se um post for aprovado **depois** da data marcada, ele vai sozinho para o **próximo dia livre (sem outro post agendado): terça ou quinta, às 9h** (horário da Bahia). Assim nenhum post se perde.
- Posts de **data comemorativa ou evento** (Natal, Ano Novo, início das aulas etc.) levam `data_fixa: true` no cabeçalho e **nunca mudam de data**. Se a data passar sem aprovação, o painel avisa e o post não vai ao ar.
- O painel e a página do diretor mostram a data em que o post vai ao ar se for aprovado agora.

## Ciclo mensal automático (n8n)

- **Aviso de pautas:** faltando 5 dias para o fim do mês (10 em dezembro), o n8n manda um WhatsApp ao diretor e à Nexus com um link para mandar pautas, eventos e novidades do mês seguinte. Prazo de 6 h, com um lembrete 3 h depois. Sem resposta, segue sozinho.
- **Criação:** a tarefa agendada do Claude pesquisa o mês, cria os posts como rascunho (`rascunho: true`, `aprovacao: nexus`) e avisa o n8n, que manda o link deste painel para a Nexus.
- **Aprovação:** quando a Nexus aprova, o site avisa o n8n (`/webhook/blog-evento`) e o diretor recebe o link do post no WhatsApp da Nexus. O botão manual de WhatsApp continua como reserva.
- **Lembretes:** todo dia às 10h13, se houver post esperando (Nexus: só os que vão ao ar nos próximos 7 dias; diretor: todos que estão com ele).
- **Publicação:** o site publica sozinho na data. A cada 15 min o n8n confere se o post abriu; se não, avisa a Nexus.
- O n8n lê a situação dos posts em `/api/blog/ciclo` (cabeçalho `x-blog-chave`, mesma chave do painel). A lista do diretor fica em `/blog/aprovar/diretor?s=…`.
