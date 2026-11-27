import { Nav } from '@/components/site/Nav';
import { Footer } from '@/components/site/Footer';
import { usePageAnimations } from '@/components/motion/usePageAnimations';
import { Hero } from '@/sections/Hero';
import { About } from '@/sections/About';
import { SelectedWork } from '@/sections/SelectedWork';
import { Stack } from '@/sections/Stack';
import { Contact } from '@/sections/Contact';
import { Activity } from '@/sections/Activity';
import { Interlude } from '@/sections/Interlude';
import { usePageTitle } from '@/lib/usePageTitle';

export function Home() {
  const ref = usePageAnimations<HTMLDivElement>();
  usePageTitle();
  return (
    <div ref={ref} data-page="/">
      <Nav />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero />
        <Interlude direction="forward" label="Selected work" />
        <SelectedWork />
        <About />
        <Interlude direction="reverse" label="Stack and activity" />
        <Stack />
        <Activity />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}
