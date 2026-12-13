
import Image from "next/image";
import Link from "next/link";

type Player = {
  id: string;
  name: string;
  image: string;
  images?: string[];
  country: string;
  category:
    | "tunggal-putra"
    | "tunggal-putri"
    | "ganda-putra"
    | "ganda-putri"
    | "ganda-campuran";
  worldRank?: number;
};

interface DetailHeroProps {
  player: Player;
  partners?: {
    id: number;
    name: string;
    slug: string;
  }[];
}

const categoryNames: Record<Player["category"], string> = {
  "tunggal-putra": "Tunggal Putra",
  "tunggal-putri": "Tunggal Putri",
  "ganda-putra": "Ganda Putra",
  "ganda-putri": "Ganda Putri",
  "ganda-campuran": "Ganda Campuran",
};

export function DetailHero({
  player,
  partners = [],
}: DetailHeroProps) {
  const isDoubles = player.category.startsWith("ganda-");

  const availableImages = [
    player.image,
    ...(player.images || []),
  ].filter((image, index, arr) => {
    return Boolean(image) && arr.indexOf(image) === index;
  });

  const images = isDoubles
    ? [
        availableImages[0] || "/shutter.png",
        availableImages[1] || "/shutter.png",
      ]
    : [availableImages[0] || "/shutter.png"];

  return (
    <section className="relative w-full overflow-hidden bg-[#243B4D]">
      <div className="absolute inset-0">
        <Image
          src="/hero-detail.png"
          alt="Badminton background"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-black/65" />
      </div>

      <div className="relative z-10 mx-auto flex min-h-[340px] max-w-[1376px] flex-col items-center justify-center gap-6 px-5 py-10 sm:px-8 lg:min-h-[320px] lg:flex-row lg:gap-10 lg:py-8">
        <div className="flex shrink-0 items-center justify-center gap-3 sm:gap-5">
          {images.map((image, index) => (
            <div key={index}
              className={`relative overflow-hidden rounded-full border-[3px] border-white shadow-xl ${
                isDoubles
                  ? "h-28 w-28 sm:h-32 sm:w-32 lg:h-36 lg:w-36"
                  : "h-32 w-32 sm:h-36 sm:w-36"
              }`}
            >
              <Image
                src={image}
                alt={`Foto atlet ${index + 1}`}
                fill
                unoptimized
                sizes="144px"
                className="object-cover"
              />
            </div>
          ))}
        </div>

        <div className="min-w-0 flex-1 text-center lg:text-left">
          <span className="inline-block rounded-full bg-[#BD6868] px-5 py-1 text-sm font-semibold text-white">
            Atlet
          </span>

          <h1 className="mt-4 break-words text-2xl font-bold leading-tight text-white sm:text-3xl lg:text-4xl">
            {player.name}
          </h1>

          <div className="mt-3 flex items-center justify-center gap-2 lg:justify-start">
            <Image
              src="/indo.png"
              alt="Indonesia"
              width={28}
              height={19}
              className="h-auto"
            />
            <span className="text-base text-white/90">
              {player.country}
            </span>
          </div>

          <p className="mt-2 text-base text-white/80">
            {categoryNames[player.category]}
          </p>
        </div>

        <div className="flex h-[112px] w-[112px] shrink-0 flex-col items-center justify-center rounded-2xl border border-white/15 bg-[#10202D]/80 text-white shadow-lg">
          <p className="text-sm text-white/70">RANK</p>
          <p className="mt-1 text-3xl font-bold">
            #{player.worldRank ?? "-"}
          </p>
        </div>
      </div>
    </section>
  );
}