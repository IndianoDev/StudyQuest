# ⚔️ StudyQuest — Jornada 2D de Estudos (Cozy Modern PWA)

Transforme sua trilha de Arquitetura e Engenharia de Software (**Udemy**, **DIO**, livros e projetos inspirados na grade FullCycle) em uma jornada 2D aconchegante com **XP permanente**, **Ouro gastável na Taverna**, **Caderno de Revisão (+25% bônus)**, **Escudo de Dia Livre**, **Seletor de Personagem (Masculino/Feminina)**, **Fogueira Comunitária com amigos** e **Notificações Web Push gratuitas no iPhone (iOS) e Desktop**.

## 🚀 Como rodar localmente no PC

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) no navegador.

## 👥 Como ativar Multi-usuário (Google + E-mail Mágico) e Fogueira Comunitária (Supabase Free Tier)

O sistema funciona **100% offline primeiro**. Para liberar contas para seus amigos, sincronização PC ↔ iPhone e visitantes ao redor da fogueira:

1. Crie um projeto gratuito no [Supabase](https://supabase.com).
2. Abra o **SQL Editor** do Supabase e execute todo o script [`supabase/schema.sql`](./supabase/schema.sql) *(cria `studyquest_states`, `public_profiles` e `campfire_reactions` com políticas RLS)*.
3. Em **Authentication → Providers → Google**, ative o login com Google usando um OAuth Client do Google Cloud Console.
4. Em **Authentication → URL Configuration**, adicione `http://localhost:3000` e a URL do seu deploy na Vercel em **Redirect URLs**.
5. Configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` no `.env.local` (ou nas variáveis de ambiente da **Vercel**).

## ☁️ Deploy Gratuito na Vercel

1. Importe este repositório em [vercel.com/new](https://vercel.com/new).
2. Adicione as variáveis de ambiente listadas em [`.env.example`](./.env.example).
3. Clique em **Deploy** — você terá um link `https://` pronto para enviar aos amigos e instalar no iPhone!

## 📱 Como instalar no iPhone (iOS 16.4+) com Tela Cheia e Push

1. Abra a URL HTTPS da Vercel no **Safari** do iPhone.
2. Toque em **Compartilhar (`⎋`)** → **Adicionar à Tela de Início (`➕`)**.
3. Abra o ícone **StudyQuest** pela Tela de Início, toque no sino de **Push & Nuvem** no topo e ative o **Web Push**.
