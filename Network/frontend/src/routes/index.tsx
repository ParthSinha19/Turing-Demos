import { createFileRoute } from "@tanstack/react-router";
import Game from '@/game/Game';
export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({ meta: [
    { title: 'The World Is a Network — Explorer Adventures' },
    { name: 'description', content: 'Explore six miniature worlds of connections, coordinates and navigation. An educational adventure for curious explorers.' },
    { property: 'og:title', content: 'The World Is a Network — Explorer Adventures' },
    { property: 'og:description', content: 'Discover connections across six interactive miniature worlds.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Game,
});
