---
# Arquivos que começam com "_" são ignorados pelo site. Copie este modelo para content/blog/<slug>.md
titulo: "Título do post"
resumo: "Uma ou duas frases que aparecem no card e no Google."
data: 2026-12-10 09:00        # horário da Bahia; data futura = post agendado (aparece sozinho na hora)
categoria: Notícias           # Notícias, Eventos, Vestibular, Carreira, Enfermagem, Fisioterapia, Pedagogia, Institucional...
autor: Equipe Farvalle
capa: /blog/<slug>/capa.jpg   # imagem em public/blog/<slug>/ (de preferência 1800px ou mais de largura)
capa_alt: "Descrição da foto"
capa_posicao: "50% 30%"       # ajuste do recorte nos cards para não cortar cabeças
tags: [tag1, tag2]
seo_titulo: "Título para o Google"   # até ~50 caracteres (o site acrescenta " | Farvalle")
seo_descricao: "Descrição para o Google, com a palavra-chave principal."   # 140 a 155 caracteres
faq:                          # opcional: vira "Perguntas frequentes" no fim do post e aparece no Google
  - pergunta: "Pergunta?"
    resposta: "Resposta curta e direta."
# data_fixa: true   # só para data comemorativa/evento: nunca muda de data
rascunho: true                # true = só aparece na prévia; tirar (ou false) para publicar
# oculto: true                # abre pelo link, mas não aparece nas listas
---

Texto em markdown. **Negrito**, *itálico*, [links](/cursos), listas, citações (>), subtítulos (##).

![Legenda da foto](/blog/<slug>/foto-1.jpg)

Vídeo do YouTube (cola o iframe do "Incorporar"):

<iframe src="https://www.youtube.com/embed/ID_DO_VIDEO" title="Vídeo" allowfullscreen></iframe>
