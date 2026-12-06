const steps = [
  {
    title: 'Pick a username',
    description: 'Your page lives at /your-username.',
  },
  {
    title: 'Add a product',
    description: 'A download, an email signup, or a link.',
  },
  {
    title: 'Share the link',
    description: 'Put it in your bio.',
  },
]

export function HowItWorks() {
  return (
    <section className="bg-gray-50 px-6 py-16 text-gray-900 md:py-24 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          How it works
        </h2>
        <ol className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="rounded-2xl border border-gray-200 bg-white p-6"
            >
              <span
                aria-hidden="true"
                className="flex size-9 items-center justify-center rounded-full bg-black text-sm font-semibold text-white"
              >
                {index + 1}
              </span>
              <h3 className="mt-4 font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
