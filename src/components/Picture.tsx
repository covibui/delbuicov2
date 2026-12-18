import Image from 'next/image'
import type { PictureData } from '@/lib/data'

/**
 * A photo fills and crops to its frame. An ink drawing is shown whole, never larger than its
 * real size, and blends into the paper. `sizes` is the drawing's width on the page;
 * set `eager` for pictures at the top of a page.
 */
export function Picture({ picture, sizes, eager }: { picture: PictureData; sizes: string; eager?: boolean }) {
  if (!picture.illustration) return <img src={picture.url} alt="" />
  const { url, alt, width, height } = picture
  return (
    <Image
      className="is-illustration"
      src={url}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      loading={eager ? 'eager' : 'lazy'}
      style={{ maxWidth: width, maxHeight: height }}
    />
  )
}
