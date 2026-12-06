interface PageBandProps {
  title: string
  subtitle?: string
}

/**
 * Black band for the top of inner marketing pages. The marketing header is
 * positioned over it, so the top padding leaves room for the 80px header.
 */
export function PageBand({ title, subtitle }: PageBandProps) {
  return (
    <section className="bg-black px-6 pt-32 pb-16 text-center text-white lg:px-8">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mx-auto mt-4 max-w-xl text-lg text-white/80">
            {subtitle}
          </p>
        )}
      </div>
    </section>
  )
}
