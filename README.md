# ⚔️ StudyQuest — Jornada 2D de Estudos (Cozy Modern PWA)

Transforme sua trilha de Arquitetura e Engenharia de Software (**Udemy**, **DIO**, livros e projetos inspirados na grade FullCycle) em uma jornada 2D aconchegante com **XP permanente**, **Ouro gastável na Taverna**, **Caderno de Revisão (+25% bônus)**, **Escudo de Dia Livre** e **Notificações Web Push gratuitas no iPhone (iOS) e Desktop**.

## 🚀 Como rodar localmente no PC

```bash
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) no navegador.

## 📱 Como instalar no seu iPhone (iOS 16.4+) com Tela Cheia e Push

1. Faça o deploy gratuito na **Vercel** (basta importar este repositório — zero custo mensal).
2. Abra a URL HTTPS gerada no **Safari** do seu iPhone.
3. Toque em **Compartilhar (`⎋`)** → **Adicionar à Tela de Início (`➕`)**.
4. Abra o app **StudyQuest** pela Tela de Início, toque em **🔔 Push & Nuvem** no topo e clique em **Ativar Web Push**.

## ☁️ Como ativar a sincronização PC ↔ iPhone no Supabase (Opcional / Gratuito)

O sistema funciona **100% offline primeiro** (salvando tudo no aparelho + exportação JSON). Quando quiser sincronizar automaticamente entre PC e iPhone:

1. Crie um projeto gratuito no [Supabase](https://supabase.com).
2. Abra o **SQL Editor** do Supabase e execute o script [`supabase/schema.sql`](./supabase/schema.sql).
3. Cole a `Project URL` e a `Anon Public Key` direto no botão **🔔 Push & Nuvem → Supabase** dentro do app (ou no arquivo `.env.local` / variáveis da Vercel) e entre com seu **E-mail Mágico**.
