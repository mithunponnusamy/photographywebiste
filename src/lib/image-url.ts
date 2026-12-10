/** URL of a resized variant via Next's image optimizer (works for any configured source). */
export function imgSrc(url: string, width: number, quality = 80) {
  return `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=${quality}`;
}
