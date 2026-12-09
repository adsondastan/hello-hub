# ADSON AI — Windows desktop shell

## Requisitos
- Windows 10 ou 11
- Node.js LTS e npm
- Google Chrome ou Microsoft Edge para testar primeiro o reconhecimento de voz na versão web

## Executar em desenvolvimento
Abra um terminal na pasta do projecto e execute:

```bash
npm install
npm run desktop:dev
```

Ou, em dois terminais:
1. `npm run dev`
2. `npm run desktop`

## Atalho global
`Ctrl + Shift + Espaço` abre/activa o ADSON AI e inicia a captura de voz através da interface.

Depois de terminar a fala, use **Enviar para janela anterior** para colar a transcrição na aplicação que estava activa antes de abrir o ADSON AI.

## Segurança e limitações desta versão
- A aplicação pede permissão para usar o microfone.
- O atalho global é registado apenas enquanto o ADSON AI está em execução.
- A inserção usa a área de transferência do Windows e envia Ctrl+V para a janela anteriormente activa.
- A transcrição usa a API de reconhecimento de voz disponível no Chromium; o suporte a português e a disponibilidade do serviço dependem do navegador, do Windows e da ligação à Internet.
- Esta é uma base de desenvolvimento, ainda não um instalador assinado. Teste primeiro em campos de texto sem conteúdo importante.
