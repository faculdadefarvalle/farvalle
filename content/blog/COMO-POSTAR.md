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

## Regras do conteúdo

- Fotos de pessoas: só alunos/professores reais da Farvalle; cada aluno nas peças do próprio curso.
- `data` futura agenda o post (entra sozinho no ar em até 10 min depois do horário).
- Categoria nova é criada automaticamente (vira filtro em /blog/categoria/<nome>).
- Matérias antigas do Prismic continuam aparecendo (categoria "Notícias"); um arquivo com o mesmo slug substitui a do Prismic.
- Endereços antigos /noticias e /posts/<slug> redirecionam para /blog.
