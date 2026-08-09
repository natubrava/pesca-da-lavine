# Aventura de Pesca da Lavine

Um passeio de barco em primeira pessoa feito para brincar de pescaria em família no Samsung Galaxy Tab A7 Lite.

## Jogar no tablet

Abra no Google Chrome:

**https://natubrava.github.io/pesca-da-lavine/**

1. Deixe o tablet na horizontal.
2. Toque em **COMEÇAR A VIAGEM**.
3. Se aparecer uma permissão de movimento, permita.
4. Segure o tablet reto e incline para a esquerda ou direita para dirigir.
5. Toque em **REMO** para navegar devagar ou em **MOTOR** para navegar mais rápido.
6. Ao chegar perto da boia de pesca, toque em **ÂNCORA**.

O botão **CENTRAR** redefine a posição reta do tablet. As setas no canto inferior esquerdo são um controle reserva.

## Colocar na tela inicial

No Chrome do tablet, abra o menu de três pontos e escolha **Adicionar à tela inicial** ou **Instalar app**. Depois do primeiro carregamento completo, o jogo também abre sem internet.

## Controles no computador

- `A` / `D` ou setas: virar
- `W` / `S`: avançar ou dar ré
- `R`: ligar/desligar remo
- `E`: ligar/desligar motor
- `Espaço`: soltar/recolher âncora

## Desenvolvimento

```bash
npm install
npm run dev
```

Validação:

```bash
npm test
npm run build
```

O perfil para tablet pode ser forçado no computador com `?quality=tablet` no fim do endereço local.

## Backup original

O estado anterior à reformulação foi preservado localmente em `BACKUPS/ORIGINAL_2026-08-09_09-29-41` e no arquivo ZIP correspondente. A pasta `BACKUPS` não é enviada ao repositório público.
