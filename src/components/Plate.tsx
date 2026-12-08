import { UtensilsCrossed } from "lucide-react";

/** A dish photo cropped as a round plate, or a quiet placeholder when there is no photo. */
export function Plate({ src, className = "size-16" }: { src?: string; className?: string }) {
  if (src) {
    return (
      // Photos are small data URLs stored with the menu item, so next/image adds nothing here.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        loading="lazy"
        className={`${className} shrink-0 rounded-full object-cover shadow-sm ring-4 ring-white`}
      />
    );
  }
  return (
    <span
      className={`${className} flex shrink-0 items-center justify-center rounded-full bg-turmeric-soft text-[#6b4a00] ring-4 ring-white`}
    >
      <UtensilsCrossed className="size-[40%]" aria-hidden="true" />
    </span>
  );
}
