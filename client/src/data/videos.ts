import gamePosts from './games.json';
import type { ContentBlock } from '@/components/FramerContent';

interface VideoProject {
  slug: string;
  title: string;
  cover: string;
  video: string;
  platform?: "youtube" | "x";
  source?: string;
  description?: string;
  content?: ContentBlock[];
  /** Self-hosted films shown in place of the cover, above the original post. */
  films?: { title: string; src: string; poster: string; width: number; height: number }[];
  /** Playground card opens the video directly instead of a detail page. */
  linkOut?: boolean;
}

// Keep the original Framer article and timestamped project breakdown intact.
const gameReel = gamePosts.find(post => post.slug === 'reel2023')!;

export const videoProjects: VideoProject[] = [
  {
    slug: 'the-future-i-want',
    title: 'The Future I Want',
    cover: '/images/videos/the-future-i-want/the-future-i-want-cover.webp',
    video: 'https://www.youtube.com/watch?v=DIhSJ-i_KPQ',
    source: 'https://agartha1.substack.com/p/the-future-i-want',
    description: 'An AI-assisted music video imagining a future where technological progress supports ecological harmony, thriving communities, and the joy of being alive. Created with Colton Orr at the Edge City Lanna hackathon in Chiang Mai, this world-building project explores many possible futures through scenes of family, culture, compassion, and connection with nature. It asks what becomes possible when we give care and gentleness as much attention as innovation.',
  },
  {
    slug: 'game-reel-2023',
    title: gameReel.title,
    cover: gameReel.cover,
    video: 'https://www.youtube.com/watch?v=CFQj7OGfxww',
    content: gameReel.content,
  },
  {
    slug: 'the-art-of-chilling',
    title: 'The Art of Chilling [at Essaouira Chill Art Hostel]',
    cover: '/images/videos/the-art-of-chilling/the-art-of-chilling-cover.webp',
    video: 'https://www.youtube.com/watch?v=eFYcTnonork',
    linkOut: true,
  },
  {
    slug: 'why-i-moved-to-bombay-beach',
    title: 'Why I Moved to Bombay Beach',
    cover: '/images/videos/why-i-moved-to-bombay-beach/cover.webp',
    video: 'https://www.youtube.com/watch?v=8oRznpVjOxs',
    linkOut: true,
  },
  {
    slug: 'edge-esmeralda-trailer',
    title: 'Edge City Shorts',
    cover: '/images/videos/edge-esmeralda-trailer/edge-esmeralda-trailer-cover.jpg',
    video: 'https://x.com/ethereum/status/1927026215744889233',
    platform: 'x',
    description: 'A series of three short films produced for Edge City, including a trailer for its collaboration with Long Journey.\nMusic, editing, copywriting and visual composition by Nico Shi.',
    films: [
      { title: 'Edge Esmeralda', src: '/images/videos/edge-esmeralda-trailer/edge-esmeralda.mp4', poster: '/images/videos/edge-esmeralda-trailer/edge-esmeralda-poster.webp', width: 1920, height: 1080 },
      { title: 'The best way to build the future is to live in it', src: '/images/videos/edge-esmeralda-trailer/to-build-the-future.mp4', poster: '/images/videos/edge-esmeralda-trailer/to-build-the-future-poster.webp', width: 2048, height: 1148 },
      { title: 'Long Journey x Edge City', src: '/images/videos/edge-esmeralda-trailer/long-journey-edge-city.mp4', poster: '/images/videos/edge-esmeralda-trailer/long-journey-edge-city-poster.webp', width: 1920, height: 1080 },
    ],
  },
];
