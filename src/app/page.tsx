// Public landing. Server component pulls a handful of services + stylists
// from the DB so the hero and gallery show real, live data.

import Link from "next/link";
import { db } from "@/lib/db";
import { Reveal } from "@/components/Reveal";

export default async function HomePage() {
  const [services, stylists] = await Promise.all([
    db.service.findMany({
      orderBy: { name: "asc" },
      take: 6,
    }),
    db.stylistProfile.findMany({
      take: 6,
      include: { user: { select: { name: true } } },
    }),
  ]);

  return (
    <div className="space-y-24 pb-20">
      <Hero />
      <HowItWorks />
      <PopularStyles services={services} />
      <MeetTheTeam
        stylists={stylists.map((s) => ({ id: s.id, name: s.user.name, bio: s.bio }))}
      />
      <Testimonials />
      <FinalCta />
    </div>
  );
}

/* ────────────────────────── Sections ────────────────────────── */

function Hero() {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-100 via-white to-brand-50 px-6 py-16 shadow-sm sm:px-12 sm:py-20">
      <div className="grain absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="relative grid gap-10 md:grid-cols-2 md:items-center">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/70 px-3 py-1 text-xs font-medium text-brand-700 backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Booking live in Lagos, Abuja & Ibadan
          </span>

          <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Look great.{" "}
            <span className="text-gradient">Skip the queue.</span>
          </h1>

          <p className="mt-4 max-w-lg text-lg text-brand-800">
            Book your next hairstyle in under a minute. Pick your look, choose
            your stylist, and see when they&apos;re free — no calls, no waiting
            around at the shop.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/services"
              className="group inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 font-semibold text-white shadow-lg shadow-brand-600/25 transition hover:-translate-y-0.5 hover:bg-brand-700 hover:shadow-xl"
            >
              Book a style
              <span className="transition group-hover:translate-x-1">→</span>
            </Link>
            <Link
              href="/stylists"
              className="rounded-xl border border-brand-300 bg-white px-6 py-3 font-semibold text-brand-700 transition hover:-translate-y-0.5 hover:bg-brand-100"
            >
              Meet our stylists
            </Link>
          </div>

          <dl className="mt-10 grid max-w-md grid-cols-3 gap-6 text-sm">
            <TinyStat n="500+" label="Happy clients" />
            <TinyStat n="30+" label="Styles offered" />
            <TinyStat n="4.9★" label="Average rating" />
          </dl>
        </div>

        <div className="relative hidden md:block">
          {/* Floating collage — three overlapping images with staggered motion */}
          <div className="relative mx-auto h-[420px] w-full max-w-md">
            <FloatingImage
              src="https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=600&q=80"
              alt="Braids"
              className="absolute left-0 top-6 h-56 w-40 rotate-[-6deg] rounded-2xl object-cover shadow-xl"
              delay="0s"
            />
            <FloatingImage
              src="https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=600&q=80"
              alt="Fade"
              className="absolute right-0 top-0 h-64 w-48 rotate-[5deg] rounded-2xl object-cover shadow-2xl"
              delay="1.5s"
            />
            <FloatingImage
              src="https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=600&q=80"
              alt="Blowout"
              className="absolute bottom-0 left-16 h-56 w-56 rotate-[-3deg] rounded-2xl object-cover shadow-xl"
              delay="3s"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function FloatingImage({
  src,
  alt,
  className,
  delay,
}: {
  src: string;
  alt: string;
  className: string;
  delay: string;
}) {
  return (
    <div className="animate-float" style={{ animationDelay: delay }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className={className} />
    </div>
  );
}

function TinyStat({ n, label }: { n: string; label: string }) {
  return (
    <div>
      <dt className="text-2xl font-bold text-brand-800">{n}</dt>
      <dd className="mt-0.5 text-xs uppercase tracking-wide text-brand-700">
        {label}
      </dd>
    </div>
  );
}

function HowItWorks() {
  const steps = [
    {
      n: "1",
      title: "Pick your style",
      body: "Braids, fades, colour, retouches — see what we offer and how long it takes.",
    },
    {
      n: "2",
      title: "Choose your time",
      body: "Only real free slots show up — no more calling to check, no more double-booking.",
    },
    {
      n: "3",
      title: "Show up and shine",
      body: "For big styles you&apos;ll pay a small deposit to lock it in. The rest you settle at the salon.",
    },
  ];

  return (
    <section>
      <Reveal>
        <div className="text-center">
          <h2 className="text-3xl font-bold sm:text-4xl">
            How it works
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-800">
            Three simple steps between you and your next look.
          </p>
        </div>
      </Reveal>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {steps.map((s, i) => (
          <Reveal key={s.n} delay={i * 120}>
            <div className="group relative h-full overflow-hidden rounded-2xl bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
              <div className="absolute -right-6 -top-8 h-32 w-32 rounded-full bg-brand-100 transition group-hover:scale-110" />
              <div className="relative">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-lg font-bold text-white">
                  {s.n}
                </div>
                <h3 className="mt-4 text-xl font-semibold">{s.title}</h3>
                <p
                  className="mt-2 text-brand-800"
                  dangerouslySetInnerHTML={{ __html: s.body }}
                />
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function PopularStyles({
  services,
}: {
  services: {
    id: string;
    name: string;
    imageUrl: string | null;
    price: unknown;
    durationMinutes: number;
    description: string | null;
  }[];
}) {
  return (
    <section>
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold sm:text-4xl">Popular styles</h2>
            <p className="mt-2 text-brand-800">
              What our clients book most this month.
            </p>
          </div>
          <Link
            href="/services"
            className="text-sm font-semibold text-brand-700 hover:underline"
          >
            See all →
          </Link>
        </div>
      </Reveal>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s, i) => (
          <Reveal key={s.id} delay={(i % 3) * 100}>
            <Link
              href={`/book/${s.id}`}
              className="group block overflow-hidden rounded-2xl bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-brand-100">
                {s.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={s.imageUrl}
                    alt={s.name}
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-4xl text-brand-300">
                    ✂
                  </div>
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 text-white">
                  <div className="text-lg font-semibold drop-shadow">
                    {s.name}
                  </div>
                  <div className="text-xs opacity-90 drop-shadow">
                    {s.durationMinutes} min · ₦{s.price?.toString()}
                  </div>
                </div>
              </div>
              <div className="p-4">
                <p className="line-clamp-2 text-sm text-brand-800">
                  {s.description ?? "Ready when you are."}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
                  Book this
                  <span className="transition group-hover:translate-x-1">
                    →
                  </span>
                </span>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function MeetTheTeam({
  stylists,
}: {
  stylists: { id: string; name: string; bio: string | null }[];
}) {
  return (
    <section>
      <Reveal>
        <div className="text-center">
          <h2 className="text-3xl font-bold sm:text-4xl">Meet the team</h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-800">
            The people who&apos;ll be doing your hair.
          </p>
        </div>
      </Reveal>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {stylists.map((s, i) => (
          <Reveal key={s.id} delay={(i % 3) * 100}>
            <div className="rounded-2xl bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-300 to-brand-600 text-xl font-bold text-white shadow">
                  {s.name
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)}
                </div>
                <div>
                  <div className="font-semibold">{s.name}</div>
                  <div className="text-xs text-brand-700">Stylist</div>
                </div>
              </div>
              {s.bio && (
                <p className="mt-3 text-sm text-brand-800">{s.bio}</p>
              )}
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Testimonials() {
  const reviews = [
    {
      name: "Amaka O.",
      role: "Regular",
      body: "I used to WhatsApp back and forth for 20 minutes just to book. Now it takes 30 seconds. My stylist Ada is the best.",
    },
    {
      name: "Kunle T.",
      role: "Fade + beard trim",
      body: "The times shown are actually free — I stopped arriving to find Tolu with a customer that ran over.",
    },
    {
      name: "Halima I.",
      role: "First-timer",
      body: "The deposit thing sounded strange at first, but honestly it makes sense — my slot was locked and I got in on time.",
    },
  ];

  return (
    <section className="rounded-3xl bg-gradient-to-br from-brand-700 to-brand-900 px-6 py-16 text-white sm:px-12">
      <Reveal>
        <div className="text-center">
          <h2 className="text-3xl font-bold sm:text-4xl">
            Clients tell it best
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-100">
            No filter — this is what our regulars actually say.
          </p>
        </div>
      </Reveal>

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {reviews.map((r, i) => (
          <Reveal key={r.name} delay={i * 120}>
            <blockquote className="h-full rounded-2xl bg-white/10 p-6 backdrop-blur-sm">
              <div className="text-2xl text-brand-200">&ldquo;</div>
              <p className="text-white/95">{r.body}</p>
              <footer className="mt-4 border-t border-white/20 pt-3 text-sm">
                <div className="font-semibold">{r.name}</div>
                <div className="text-brand-200">{r.role}</div>
              </footer>
            </blockquote>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-brand-50 px-6 py-16 text-center shadow-inner sm:px-12">
      <div className="grain absolute inset-0 opacity-40" aria-hidden="true" />
      <Reveal>
        <h2 className="relative text-3xl font-bold sm:text-4xl">
          Your next look is one tap away
        </h2>
        <p className="relative mx-auto mt-3 max-w-xl text-brand-800">
          Free to sign up. Cancel any time. Only pay a deposit for the big
          styles.
        </p>
        <div className="relative mt-8 flex justify-center gap-3">
          <Link
            href="/register"
            className="rounded-xl bg-brand-600 px-8 py-3 font-semibold text-white shadow-lg shadow-brand-600/25 transition hover:-translate-y-0.5 hover:bg-brand-700"
          >
            Create your account
          </Link>
          <Link
            href="/services"
            className="rounded-xl border border-brand-300 bg-white px-8 py-3 font-semibold text-brand-700 transition hover:-translate-y-0.5 hover:bg-brand-100"
          >
            Browse styles
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
