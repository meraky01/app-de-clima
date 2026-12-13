# App de clima 🌦️

App de clima em HTML, CSS e JavaScript puro, consumindo a API gratuita
[Open-Meteo](https://open-meteo.com) — sem chave e sem cadastro.

▶️ **Use agora:** https://app-de-clima-eight.vercel.app

## Como usar

Abra o arquivo `index.html` no navegador. Não precisa instalar nada.

- Busque qualquer cidade do mundo pelo nome
- Veja temperatura atual, condição do tempo, máxima e mínima do dia
- Previsão das próximas 24 horas, hora a hora
- Previsão dos próximos 7 dias com barra de temperatura
- Detalhes: sensação térmica, umidade, vento, pressão, UV,
  chance de chuva, nascer e pôr do sol
- Fundo da tela muda conforme o tempo e o dia/noite na cidade
- Botão 📍 usa sua localização atual
- Alterne entre °C e °F
- Salve cidades favoritas com a estrela (ficam no `localStorage`)

## Como funciona

1. A **API de geocoding** da Open-Meteo transforma o nome da cidade
   em latitude e longitude.
2. A **API de previsão** recebe as coordenadas e devolve clima atual,
   previsão por hora e por dia em JSON.
3. O `weather_code` da resposta (código da OMM/WMO) é traduzido
   para texto e ícone em português no `script.js`.

## Estrutura

```
index.html   estrutura da página
style.css    visual, incluindo os temas de fundo
script.js    chamadas à API e renderização
```

## Ideias para evoluir

- [ ] Gráfico de temperatura das próximas 24 horas
- [ ] Alerta de chuva nas próximas horas
- [ ] Comparar o clima de duas cidades lado a lado
- [ ] Tema claro/escuro manual
