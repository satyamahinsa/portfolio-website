// Lets the navbar choose which category the Projects section shows.
// On the home page the navbar fires an event; from other pages it links to /?category=<name>#projects.

export const PROJECT_CATEGORY_EVENT = "select-project-category";

/** Ask the Projects section (on this page) to switch to a category. */
export function selectProjectCategory(name: string) {
  window.dispatchEvent(new CustomEvent<string>(PROJECT_CATEGORY_EVENT, { detail: name }));
}

/** Link to a project category from any page. */
export function projectCategoryHref(name: string, onHome: boolean) {
  return onHome ? "#projects" : `/?category=${encodeURIComponent(name)}#projects`;
}
