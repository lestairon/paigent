// slugify: lowercase a title and join its words with single dashes.
export function slugify(title) {
  return String(title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
}
