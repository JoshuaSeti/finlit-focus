import { Layout } from '@/components/layout/Layout';

const SECTIONS = [
  ['What we collect', 'Your name, email, town, age and gender if you give them. Your lessons, progress and when you use FinLit. Your twin answers, interests, weekly votes, contact channels you add, your sign out card and anything you choose to share. Your questions to Fin, your WhatsApp number and messages. A random ID in your browser.'],
  ['Why we use it', 'To run your account and lessons, answer your questions, send reminders you ask for, connect you with people you choose, and see what to improve.'],
  ['Who sees it', 'The FinLit team. Services that run FinLit for us, such as hosting, WhatsApp and AI providers, which may process data outside Zambia. Other learners see only what you choose to show. We do not sell your data.'],
  ['Your choices', 'You can ask to see, correct or delete your data. Send STOP on WhatsApp to end messages. If you are under 18, ask a parent or guardian before using FinLit.'],
  ['How long we keep it', 'While you have an account, or until you ask us to delete it, unless the law requires us to keep it.'],
  ['Contact us', 'info@finlit-zm.org'],
];

export default function Privacy() {
  return (
    <Layout>
      <article className="font-apple mx-auto max-w-2xl space-y-4 px-4 py-12">
        <h1 className="text-3xl font-semibold">Privacy policy</h1>
        {SECTIONS.map(([title, body]) => (
          <section key={title} className="rounded-3xl border border-border/80 bg-card p-5">
            <h2 className="font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{body}</p>
          </section>
        ))}
      </article>
    </Layout>
  );
}
