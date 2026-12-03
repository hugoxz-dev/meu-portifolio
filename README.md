# Hugo Cavalcante — Portfólio

Portfólio pessoal de **Hugo Cavalcante**, estudante de Engenharia da Computação (CEUMA, São Luís - MA) com foco em desenvolvimento full stack e inteligência artificial.

Site estático em **HTML, CSS e JavaScript puro**, sem etapa de build.

## Estrutura

```
meu-portifolio/
├── index.html          Estrutura e conteúdo do site
├── styles.css          Estilos (monocromático, Big Shoulders + Geist, responsivo)
├── script.js           Carregamento, scroll suave, dither WebGL do hero, globo,
│                       ilustrações generativas, projetos em rolagem horizontal
├── music.js          Player com trilha generativa "Maré de São Luís" (Web Audio)
├── api/geo.js          Função Vercel: localização aproximada do visitante (globo)
├── favicon.svg         Favicon (esfera pontilhada com marcador de São Luís)
└── assets/
    └── land-mask.js    Máscara de terra 1°×1° (gerada do world-atlas) para o globo
```

Bibliotecas via CDN: GSAP 3.12.5 + ScrollTrigger e Lenis 1.1.13. Sem build.
Ao alterar `styles.css` ou `script.js`, aumente o `?v=` em `index.html`.

## Rodar localmente

Abra `index.html` no navegador, ou use a extensão **Live Server** do VS Code.

## Deploy

Hospedado na **Vercel** como site estático: basta importar o repositório, sem comando de build e sem configuração extra.

## Contato

- GitHub: [github.com/hugoxz-dev](https://github.com/hugoxz-dev)
- LinkedIn: [linkedin.com/in/hugocavalcante-dev](https://linkedin.com/in/hugocavalcante-dev)
- E-mail: cavalcantehugo627@gmail.com
