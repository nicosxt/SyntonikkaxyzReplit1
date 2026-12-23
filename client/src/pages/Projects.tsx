type Project = { href: string; title: string; note: string; image: string; alt: string };

// Standalone experiences live outside the normal site shell, so they use plain
// links (full page loads) instead of client-side routing.
const projects: Project[] = [
  {
    href: "/gramarcyhole",
    title: "Our Secret Manhattan Loft",
    note: "Gramarcy · interactive 3D loft",
    image: "/images/projects/gramarcy-hole.jpg",
    alt: "Isometric cutaway of a loft with a red bed, patchwork wall and checkered floor against a blue sky.",
  },
  {
    href: "/gramarcyhydroponics",
    title: "Gramarcy Hydroponics",
    note: "Gramarcy · interactive 3D garden room",
    image: "/images/projects/gramarcy-hydroponics.jpg",
    alt: "Isometric night room with a fridge, a hydroponic tower garden by the window and a cat.",
  },
  {
    href: "/joycon2027/",
    title: "JoyCon 2027",
    note: "Event experience",
    image: "/images/projects/joycon2027.jpg",
    alt: "Pastel isometric illustration of a floating temple with roller coasters over a city and bay.",
  },
];

export default function Projects() {
  return (
    <section className="w-full md:w-[70vw] mx-auto py-12 md:py-20" aria-labelledby="projects-heading">
      <h1 id="projects-heading" className="sr-only">Projects</h1>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {projects.map((p) => (
          <li key={p.href}>
            <a href={p.href} className="group block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 rounded-sm">
              <div className="aspect-[4/3] overflow-hidden bg-black/10">
                <img
                  src={p.image}
                  alt={p.alt}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <p className="mt-3 text-heading font-light text-gray-800 dark:text-white">{p.title}</p>
              <p className="text-body text-gray-600 dark:text-gray-300">{p.note}</p>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
