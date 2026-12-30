import { lazy, useState, type ComponentType } from "react";

type PageModule = { default: ComponentType<any> };

// A lazy page that can be downloaded ahead of time. Once it has loaded it
// renders immediately, so switching tabs never shows an empty page in between.
export function preloadable(load: () => Promise<PageModule>) {
  let loaded: ComponentType<any> | null = null;
  const loadPage = () => load().then(module => {
    loaded = module.default;
    return module;
  });
  const LazyPage = lazy(loadPage);

  function Page(props: any) {
    // Chosen once per mount so a finished download never remounts the page.
    const [Component] = useState<ComponentType<any>>(() => loaded ?? LazyPage);
    return <Component {...props} />;
  }

  // A failed preload is ignored; opening the page simply tries again.
  const preload = () => { void loadPage().catch(() => {}); };
  return Object.assign(Page, { preload });
}
