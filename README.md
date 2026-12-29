# Minhas cartas
Álbum pessoal de cartas Pokémon para iPhone. Site estático, publicado pelo GitHub Pages a partir da raiz da branch `main`. No Safari, use Compartilhar > Adicionar à Tela de Início.

## Atualizar com coleções novas
1. Baixe https://github.com/PokemonTCG/pokemon-tcg-data
2. `python3 tools/build_catalogo.py <pasta baixada>`
3. `python3 tools/build_indice.py cache.npz` (precisa de numpy e Pillow; baixa ~3 GB na primeira vez)
4. Em `sw.js`, troque `app-v1` por `app-v2` para o iPhone buscar a versão nova.

Coleções novas podem precisar de uma linha em `TD`, no `build_catalogo.py` (imagens no TCGdex).
