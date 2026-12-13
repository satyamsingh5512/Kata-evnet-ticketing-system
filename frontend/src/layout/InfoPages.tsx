import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { CardRow, CardRowItem } from '../discover/CardRow';
import { selectForCity } from '../discover/catalog';
import { useCity } from '../discover/CityContext';
import { MovieCard } from '../discover/MovieCard';
import { WithCatalog } from '../discover/useCatalog';

const CONTACT_EMAIL = 'hello@boxoffice.example';
const primaryLinkClass =
  'inline-flex min-h-11 items-center rounded-lg bg-stamp px-5 font-semibold text-white transition hover:bg-stamp-dark';
const secondaryLinkClass =
  'inline-flex min-h-11 items-center rounded-lg border border-line bg-card px-5 font-semibold transition hover:border-ink-muted';

function InfoPage({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro: string; children: ReactNode }) {
  return (
    <article className="fade-in mx-auto flex max-w-3xl flex-col gap-6">
      <header>
        {eyebrow && <p className="text-xs font-semibold tracking-widest text-accent uppercase">{eyebrow}</p>}
        <h1 className="mt-1 text-3xl font-bold">{title}</h1>
        <p className="mt-2 text-lg leading-relaxed text-ink-muted">{intro}</p>
      </header>
      {children}
    </article>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="reveal rounded-xl bg-card p-5 shadow-ticket">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-2 leading-relaxed text-ink-muted">{children}</div>
    </section>
  );
}

export function StreamPage() {
  const { city } = useCity();

  return (
    <WithCatalog>
      {(catalog) => {
        const { premieres, movies } = selectForCity(catalog, city);
        return (
          <div className="flex flex-col gap-10">
            <header className="fade-in -mx-4 bg-night px-6 py-10 text-white sm:-mx-6 sm:rounded-xl sm:px-10 lg:mx-0">
              <p className="text-xs font-semibold tracking-widest text-accent">PREMIERES EVERY FRIDAY</p>
              <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Box Office Stream</h1>
              <p className="mt-2 max-w-xl text-white/80">
                New films to watch at home in {city}. Listings here are sample data for the demo, so there is no player yet.
              </p>
            </header>
            <CardRow title="Premieres">
              {premieres.map((movie) => (
                <CardRowItem key={movie.id}>
                  <MovieCard movie={movie} />
                </CardRowItem>
              ))}
            </CardRow>
            <CardRow title="Popular to rent" seeAllHref="/movies">
              {movies.map((movie) => (
                <CardRowItem key={movie.id}>
                  <MovieCard movie={movie} />
                </CardRowItem>
              ))}
            </CardRow>
          </div>
        );
      }}
    </WithCatalog>
  );
}

export function OffersPage() {
  return (
    <WithCatalog>
      {(catalog) => (
        <InfoPage eyebrow="Save on your next plan" title="Offers" intro="Sample offers for the demo. Codes are shown so you can see the layout; checkout does not apply them yet.">
          <ul className="grid gap-4 sm:grid-cols-2">
            {catalog.offers.map((offer) => (
              <li key={offer.id} className="reveal flex flex-col gap-3 rounded-xl bg-card p-5 shadow-ticket">
                <h2 className="text-lg font-bold">{offer.title}</h2>
                <p className="flex-1 text-sm text-ink-muted">{offer.detail}</p>
                <p className="w-fit rounded-lg border-2 border-dashed border-accent/60 px-3 py-1 font-mono text-sm font-semibold tracking-wider">
                  {offer.code}
                </p>
              </li>
            ))}
          </ul>
          <Link to="/events" viewTransition className={`${primaryLinkClass} w-fit`}>
            Browse events
          </Link>
        </InfoPage>
      )}
    </WithCatalog>
  );
}

export function ListYourShowPage() {
  const { isAdmin } = useAuth();

  return (
    <InfoPage eyebrow="For organisers" title="List your show" intro="Comedy night, concert, workshop or match: put it in front of people looking for plans this week.">
      <ol className="grid gap-4 sm:grid-cols-3">
        {[
          ['Tell us about it', 'Name, venue, date, price and how many seats you have.'],
          ['We set it up', 'An admin creates the event with a short code so it is easy to find.'],
          ['Sell seats', 'People book straight away, and seat counts can never oversell.'],
        ].map(([title, detail], index) => (
          <li key={title} className="reveal rounded-xl bg-card p-5 shadow-ticket">
            <p className="text-sm font-semibold text-accent">Step {index + 1}</p>
            <p className="mt-1 font-bold">{title}</p>
            <p className="mt-1 text-sm text-ink-muted">{detail}</p>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-3">
        {isAdmin ? (
          <Link to="/admin/events" viewTransition className={primaryLinkClass}>
            Create an event
          </Link>
        ) : (
          <a href={`mailto:${CONTACT_EMAIL}?subject=List%20my%20show`} className={primaryLinkClass}>
            Email us about your show
          </a>
        )}
        <Link to="/help" viewTransition className={secondaryLinkClass}>
          Read the FAQ
        </Link>
      </div>
    </InfoPage>
  );
}

export function CorporatesPage() {
  return (
    <InfoPage eyebrow="For teams" title="Corporates" intro="Offsites, team nights and client events, booked in one go.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Card title="Group bookings">Book up to 10 seats per booking for any live event, and as many bookings as your team needs.</Card>
        <Card title="One place to track">Every booking shows in My bookings with its status, so the organiser always knows who is going.</Card>
        <Card title="Workshops and talks">Conferences and workshops are a category of their own, easy to filter by date and price.</Card>
        <Card title="Talk to us">
          For larger groups write to{' '}
          <a href={`mailto:${CONTACT_EMAIL}?subject=Corporate%20booking`} className="font-medium text-stamp underline underline-offset-4">
            {CONTACT_EMAIL}
          </a>
          .
        </Card>
      </div>
      <Link to="/events?category=CONFERENCE" viewTransition className={`${primaryLinkClass} w-fit`}>
        See workshops and talks
      </Link>
    </InfoPage>
  );
}

export function GiftCardsPage() {
  return (
    <InfoPage eyebrow="Give a night out" title="Gift Cards" intro="Gift cards are on the way. Until then, the easiest gift is a booked seat.">
      <div className="reveal relative overflow-hidden rounded-2xl bg-linear-to-br from-accent via-fuchsia-700 to-night p-8 text-white shadow-xl">
        <span aria-hidden="true" className="absolute -top-10 -right-10 h-40 w-40 rounded-full border-[20px] border-white/10" />
        <p className="text-sm font-semibold tracking-widest text-white/80">BOX OFFICE</p>
        <p className="mt-6 text-3xl font-bold">Gift card</p>
        <p className="mt-1 text-white/80">Coming soon</p>
      </div>
      <Card title="Gift a booking today">
        Book the seats yourself and forward the confirmation from My bookings. Your friend gets the same seats on the day.
      </Card>
      <Link to="/events" viewTransition className={`${primaryLinkClass} w-fit`}>
        Find something to gift
      </Link>
    </InfoPage>
  );
}

export function AboutPage() {
  return (
    <InfoPage title="About Box Office" intro="Box Office is a demo ticketing app built for the Incubyte TDD kata. It helps you find plans in your city and book seats for live events.">
      <Card title="What is real here">
        Live events, bookings, cancellations, the admin tools and the booking assistant all run against a real API and database.
      </Card>
      <Card title="What is sample data">
        Movies, ratings, the themed rows on the home page, activities and offers are made up to show the layout.
      </Card>
      <section id="contact" className="reveal scroll-mt-32 rounded-xl bg-card p-5 shadow-ticket">
        <h2 className="text-lg font-bold">Contact</h2>
        <p className="mt-2 text-ink-muted">
          Write to{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-stamp underline underline-offset-4">
            {CONTACT_EMAIL}
          </a>{' '}
          or ask the booking assistant.
        </p>
      </section>
    </InfoPage>
  );
}

const FAQ = [
  ['How do I book?', 'Open an event, press Book, choose how many tickets and confirm. The seats are yours as soon as you see the confirmation.'],
  ['Can I cancel?', 'Yes, from My bookings, any time before the event starts. The seats go back on sale straight away.'],
  ['Why can I not book an event?', 'It is either sold out or it has already started. The card says which.'],
  ['Can the assistant book for me?', 'It can find events and prepare a booking or a cancellation, but nothing happens until you press Confirm.'],
  ['Are the movies real?', 'No. Movies, ratings and some home page rows are sample data for this demo.'],
];

export function HelpPage() {
  return (
    <InfoPage title="Help and support" intro="Answers to the questions people ask most. Still stuck? The booking assistant can help.">
      <div className="flex flex-col gap-3">
        {FAQ.map(([question, answer]) => (
          <details key={question} className="reveal group rounded-xl bg-card p-4 shadow-ticket">
            <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
              {question}
              <span aria-hidden="true" className="text-ink-muted transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 leading-relaxed text-ink-muted">{answer}</p>
          </details>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Link to="/assistant" viewTransition className={primaryLinkClass}>
          Ask the assistant
        </Link>
        <Link to="/bookings" viewTransition className={secondaryLinkClass}>
          My bookings
        </Link>
      </div>
    </InfoPage>
  );
}

export function TermsPage() {
  return (
    <InfoPage title="Terms" intro="The short version of how bookings work on this demo.">
      <Card title="Bookings">A booking is confirmed once you see the confirmation. Prices are the price on the event when you book.</Card>
      <Card title="Cancellations">You can cancel a confirmed booking before the event starts. Each booking can be cancelled once.</Card>
      <Card title="Accounts">Keep your password to yourself. Admin accounts are created by the team, not through sign-up.</Card>
      <Card title="Demo">This is a demo for a coding kata. No payment is taken and no real tickets are issued.</Card>
    </InfoPage>
  );
}

export function PrivacyPage() {
  return (
    <InfoPage title="Privacy" intro="What this demo stores about you, and what it does not.">
      <Card title="What we keep">Your name, email, a hashed password, and your bookings. Passwords are hashed with scrypt and never stored as typed.</Card>
      <Card title="In your browser">Your login token and your chosen city are kept in local storage so you stay signed in and see your city.</Card>
      <Card title="The assistant">Messages you send the assistant go to Google Gemini to prepare an answer. Your bookings are only shared with it when you ask about them.</Card>
      <Card title="What we never do">We do not sell data, show ads or share your bookings with other users.</Card>
    </InfoPage>
  );
}

export function NotFoundPage() {
  return (
    <div className="fade-in mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
      <p aria-hidden="true" className="text-7xl font-bold text-accent">404</p>
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-ink-muted">This page may have moved, or the show is over. Here are some ways back.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link to="/" viewTransition className={primaryLinkClass}>
          Back to home
        </Link>
        <Link to="/events" viewTransition className={secondaryLinkClass}>
          Browse events
        </Link>
      </div>
    </div>
  );
}
