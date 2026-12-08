'use client'

import Link from 'next/link'
import { useState } from 'react'

export function UpdateImage({
  image,
  href,
  className,
  loading,
}: {
  image: { url: string; alt: string }
  href: string
  className: string
  loading: 'eager' | 'lazy'
}) {
  const [failed, setFailed] = useState(false)
  if (failed) return null

  return (
    <Link
      className={className}
      href={href}
      tabIndex={image.alt ? undefined : -1}
      aria-hidden={image.alt ? undefined : true}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt={image.alt}
        className="aspect-[16/10] w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
        loading={loading}
        onError={() => setFailed(true)}
        ref={(node) => {
          // Also catch an image that failed before React attached the error handler.
          if (node?.complete && !node.naturalWidth) setFailed(true)
        }}
        src={image.url}
      />
    </Link>
  )
}
