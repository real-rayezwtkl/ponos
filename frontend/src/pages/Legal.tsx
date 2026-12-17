import type { ReactNode } from 'react'
import { Wordmark } from '../components/Logo'
import { LEGAL } from '../legal/config'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-2 space-y-3 text-sm leading-relaxed text-text">{children}</div>
    </section>
  )
}

const List = ({ items }: { items: ReactNode[] }) => (
  <ul className="list-disc space-y-1.5 pl-5">
    {items.map((it, i) => (
      <li key={i}>{it}</li>
    ))}
  </ul>
)

function Contact() {
  return (
    <p>
      {LEGAL.contactEmail && (
        <>
          Email: <a className="text-accent-ink underline" href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>
          <br />
        </>
      )}
      Issue tracker: <a className="text-accent-ink underline" href={LEGAL.contactUrl}>{LEGAL.contactUrl}</a>
    </p>
  )
}

function Privacy() {
  return (
    <>
      <h1 className="text-3xl font-semibold">Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted">Last updated {LEGAL.lastUpdated}</p>
      <p className="mt-6 text-sm leading-relaxed text-text">
        Ponos (“the Service”) is a free, open-source productivity app — to-do lists, tags, groups, buddies, a Pomodoro timer, a calendar and a timeline
        planner. It is operated by {LEGAL.operator}. This policy explains what we collect, why, and the choices you have.
      </p>

      <Section title="What we collect">
        <List
          items={[
            <><strong>Account details.</strong> Your name, email address and username. If you sign in with Google or GitHub, the provider shares your name, email address and profile information (such as a profile picture link); we store that account record but only use your name and email. If you register with email and password, we store a salted, hashed password — never the password itself.</>,
            <><strong>Content you create.</strong> Tasks, tags, notes, groups and memberships, buddy connections, calendar events, availability windows, Pomodoro sessions, notification records, and files you attach to tasks (up to 5 MB each).</>,
            <><strong>Preferences.</strong> Your theme (light/dark) and accent colour.</>,
            <><strong>Technical data.</strong> A session cookie and a CSRF cookie that keep you signed in and protect your account. Your browser's local storage keeps your theme and filter choices on your device. Our hosting providers keep routine server logs (such as IP address and request times) for security and reliability.</>,
          ]}
        />
        <p>We do not use advertising, analytics or tracking cookies, and we do not build advertising profiles.</p>
      </Section>

      <Section title="How we use it">
        <p>
          Only to run the Service: to sign you in, show you your own data, let you share what you choose with other people, send in-app notifications, and keep the
          Service secure and working.
        </p>
      </Section>

      <Section title="Google user data">
        <p>
          If you choose “Continue with Google”, Ponos requests only the basic sign-in scopes (your email address and basic profile). We use them solely to create and
          identify your Ponos account. We do not access any other Google data, do not sell it, do not use it for advertising, and do not transfer it to anyone except
          the infrastructure providers listed below that store it on our behalf.
        </p>
        <p>
          Ponos’s use and transfer of information received from Google APIs adheres to the{' '}
          <a className="text-accent-ink underline" href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>,
          including the Limited Use requirements.
        </p>
      </Section>

      <Section title="Who can see your data">
        <List
          items={[
            <>People you choose: members of a group you join can see that group’s tasks, shared notes and calendar; a buddy can see tasks you assign to each other. Tags you add are personal and are not visible to others.</>,
            <>Service providers that host the Service: Vercel (website and request routing), Render (application server and PostgreSQL database), and, if enabled, an S3-compatible object store for attachments. They process data only to provide hosting.</>,
            <>Authorities, where we are legally required to.</>,
          ]}
        />
        <p>We do not sell your personal information.</p>
      </Section>

      <Section title="Retention and deletion">
        <p>
          We keep your data while your account exists. You can delete tasks, tags, groups you own, calendar events, notes, attachments and buddy connections yourself in
          the app, and deleting them removes them from our database (stored attachment files are deleted with them). To delete your whole account and everything
          attached to it, contact us using the details below and we will do so.
        </p>
      </Section>

      <Section title="Security">
        <p>
          Traffic is encrypted with HTTPS, passwords are hashed, and sessions use secure cookies. No online service is perfectly secure, so please use a strong, unique
          password.
        </p>
      </Section>

      <Section title="Children">
        <p>The Service is not directed to children under 13, and we do not knowingly collect their data.</p>
      </Section>

      <Section title="Changes">
        <p>If we change this policy we will update the date above and, for material changes, tell you in the app.</p>
      </Section>

      <Section title="Contact">
        <Contact />
      </Section>
    </>
  )
}

function Terms() {
  return (
    <>
      <h1 className="text-3xl font-semibold">Terms of Service</h1>
      <p className="mt-2 text-sm text-muted">Last updated {LEGAL.lastUpdated}</p>
      <p className="mt-6 text-sm leading-relaxed text-text">
        By creating an account or using Ponos (“the Service”), operated by {LEGAL.operator}, you agree to these terms. If you don’t agree, please don’t use the Service.
      </p>

      <Section title="Your account">
        <p>
          You sign in with Google, GitHub or an email and password. You’re responsible for keeping your credentials safe and for activity under your account. You must be at
          least 13 years old.
        </p>
      </Section>

      <Section title="Acceptable use">
        <List
          items={[
            'Don’t use the Service for anything unlawful, or to harass, threaten or spam other people.',
            'Don’t upload malware or content you don’t have the right to share.',
            'Don’t try to access other people’s data, disrupt the Service, or bypass its limits (including the 5 MB attachment limit and rate limits).',
          ]}
        />
      </Section>

      <Section title="Your content">
        <p>
          You own the tasks, notes, files and other content you create. By sharing something with a group or buddy you allow them to view it as the Service intends. You give us
          the limited permission needed to store and display your content to provide the Service.
        </p>
      </Section>

      <Section title="Availability and changes">
        <p>
          Ponos is a free, open-source project run on free-tier hosting. It may be slow to start after idle periods, change, or be unavailable at times, and features may be
          added or removed. Please keep your own copy of anything important.
        </p>
      </Section>

      <Section title="No warranty; limited liability">
        <p>
          The Service is provided “as is” and “as available”, without warranties of any kind. To the fullest extent permitted by law, we are not liable for indirect or
          consequential losses, or for loss of data, arising from your use of the Service.
        </p>
      </Section>

      <Section title="Ending your use">
        <p>
          You can stop using the Service at any time and ask us to delete your account. We may suspend accounts that break these terms or put the Service or other users at
          risk.
        </p>
      </Section>

      <Section title="Open source">
        <p>
          The Ponos source code is released under the MIT licence at{' '}
          <a className="text-accent-ink underline" href={LEGAL.sourceUrl}>{LEGAL.sourceUrl}</a>. These terms apply to using the hosted Service, not to the licence of the code.
        </p>
      </Section>

      <Section title="Changes and contact">
        <p>We may update these terms; the date above shows the latest version. Continued use after a change means you accept it.</p>
        <Contact />
      </Section>
    </>
  )
}

/** Public page (no sign-in needed) — linked from the Google sign-in consent screen. */
export default function Legal({ kind }: { kind: 'privacy' | 'terms' }) {
  return (
    <div className="min-h-full">
      <header className="border-b border-border px-5 py-4">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <a href="/" aria-label="Ponos home">
            <Wordmark />
          </a>
          <nav className="flex gap-4 text-sm text-muted">
            <a href="/privacy" className={kind === 'privacy' ? 'text-fg' : 'hover:text-fg'}>Privacy</a>
            <a href="/terms" className={kind === 'terms' ? 'text-fg' : 'hover:text-fg'}>Terms</a>
            <a href="/" className="hover:text-fg">Open app</a>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-5 py-10 pb-20">{kind === 'privacy' ? <Privacy /> : <Terms />}</main>
    </div>
  )
}
