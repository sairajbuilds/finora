
import { Construction } from "lucide-react";

interface PagePlaceholderProps {
  title: string;
  description: string;
}

export default function PagePlaceholder({
  title,
  description,
}: PagePlaceholderProps) {
  return (
    <section>
      <div className="mb-8">
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
          {title}
        </h2>
        <p className="mt-2 text-sm text-zinc-500">{description}</p>
      </div>

      <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white px-6 text-center">
        <div className="rounded-2xl bg-emerald-50 p-4">
          <Construction size={28} className="text-emerald-600" />
        </div>

        <h3 className="mt-5 text-lg font-semibold text-zinc-900">
          We're building this section
        </h3>

        <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-500">
          {description}
        </p>
      </div>
    </section>
  );
}
