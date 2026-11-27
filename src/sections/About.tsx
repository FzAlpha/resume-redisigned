import { SectionHeader } from '@/components/site/SectionHeader';
import { profile } from '@/content/profile';

export function About() {
  return (
    <section id="about" data-journey="lavender" className="container-x scroll-mt-28 py-[clamp(6rem,14vw,12rem)]">
      <SectionHeader
        index="02"
        label="About"
        aside={`B.Tech CSE · ${profile.education.institution} · Class of ${profile.education.graduation}`}
      />

      <div className="mt-[clamp(3rem,6vw,5rem)] grid gap-12 md:grid-cols-12 md:gap-6">
        <div className="md:col-span-8">
          <p data-scrub-words className="text-statement text-pretty">
            {profile.statement}
          </p>
        </div>

        <figure className="md:col-span-4 md:col-start-9">
          {/* Clip reveal on the wrapper, zoom on the frame, Ukiyo drift on the image: three layers, no conflicts. */}
          <div data-clip-reveal className="overflow-hidden">
          <div className="group relative aspect-[3/4] overflow-hidden rounded-sm bg-muted">
            <img
              data-parallax
              src={profile.portrait}
              alt={`Portrait of ${profile.name.first} ${profile.name.last}`}
              width={752}
              height={1000}
              loading="lazy"
              decoding="async"
              className="size-full object-cover grayscale transition-[filter] duration-700 ease-out-expo group-hover:grayscale-0"
            />
          </div>
          </div>
          <figcaption className="mt-3 flex justify-between text-label text-muted-foreground">
            <span>@{profile.handle}</span>
            <span>{profile.education.focus.split(',')[0]}</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
