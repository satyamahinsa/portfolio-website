export const ACCEPT = "image/jpeg,image/png,image/webp";
const MAX_MB = 10;

/** What is wrong with this file, or null when it looks fine. */
export function problemWith(file: Pick<File, "name" | "type" | "size">): string | null {
  if (/\.hei[cf]$/i.test(file.name) || /^image\/hei[cf]/.test(file.type)) return "HEIC photos can't be opened here. Save it as JPG or PNG first.";
  if (!ACCEPT.split(",").includes(file.type)) return "This isn't a JPG, PNG, or WebP photo.";
  if (file.size > MAX_MB * 1024 * 1024) return `This photo is over ${MAX_MB} MB.`;
  return null;
}
