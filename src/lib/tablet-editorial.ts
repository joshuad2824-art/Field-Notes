/** Responsive browser tablet class. Preserve wide mouse/keyboard desktop behavior. */
export const TABLET_WINDOW = '(min-width: 600px) and (max-width: 999px) and (min-height: 500px), (min-width: 1000px) and (max-width: 1440px) and (min-height: 500px) and (any-pointer: coarse)'
export const TABLET_AGENDA = '(min-width: 700px) and (max-width: 999px) and (min-height: 500px), (min-width: 1000px) and (max-width: 1440px) and (min-height: 500px) and (any-pointer: coarse)'

export function trackTabletEditorial() {
  const query = window.matchMedia(TABLET_WINDOW)
  const apply = () => document.documentElement.classList.toggle('web-tablet-editorial', query.matches)
  apply()
  query.addEventListener('change', apply)
}
