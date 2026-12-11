import Image from "next/image";
import Link from "next/link";
import { Player } from "@/lib/players";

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

export function DetailHero({ player, partners = [] }: DetailHeroProps) {
  const playerImage = player.image || "/shutter.png";

  return (
    <section className="relative min-h-[390px] w-full overflow-hidden bg-[#243B4D] sm:min-h-[370px] lg:h-80 lg:min-h-0">
      <div className="absolute inset-0">
        <Image
          src="/hero-detail.png"
          alt="Badminton background"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-black/60" />
      </div>

      <div className="absolute -right-20 -top-32 h-80 w-80 rounded-full bg-[#914747]/20 blur-3xl" />
      <div className="absolute inset-0 bg-black/10" />

      <div className="relative z-10 mx-auto flex min-h-[390px] w-full max-w-[1376px] flex-col items-center justify-center px-5 pb-6 pt-8 sm:min-h-[370px] sm:px-6 lg:h-80 lg:min-h-0 lg:flex-row lg:justify-start lg:gap-6 lg:py-0">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-4 border-white shadow-xl sm:h-28 sm:w-28 lg:h-[150px] lg:w-[150px]">
          <Image
            src={playerImage}
            alt={player.name}
            fill
            sizes="(max-width: 640px) 96px, (max-width: 1024px) 112px, 150px"
            unoptimized
            className="object-cover"
          />
        </div>

        <div className="mt-4 w-full max-w-[430px] lg:mt-0 lg:max-w-none">
          <div className="flex justify-center lg:justify-start">
            <span className="inline-block rounded-full bg-[#BD6868] px-4 py-1 text-[10px] font-semibold text-white sm:text-xs">
              Atlet
            </span>
          </div>

          <div className="mt-3 flex items-center gap-4">
            <div className="min-w-0 flex-1 text-left">
              {partners.length > 0 ? (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  {partners.map((partner, index) => (
                    <span key={partner.id} className="flex items-center gap-2">
                      <Link
                        href={`/pemain/${partner.slug}`}
                        className="break-words text-xl font-bold leading-tight text-white transition hover:text-[#E8B5B5] hover:underline sm:text-2xl lg:text-4xl"
                      >
                        {partner.name}
                      </Link>

                      {index < partners.length - 1 && (
                        <span className="text-xl text-white sm:text-2xl lg:text-4xl">
                          /
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              ) : (
                <h1 className="break-words text-xl font-bold leading-tight text-white sm:text-2xl lg:text-4xl">
                  {player.name}
                </h1>
              )}

              <div className="mt-2 flex items-center gap-2">
                <Image
                  src="/indo.png"
                  alt="Indonesia"
                  width={20}
                  height={14}
                  className="h-[14px] w-5 object-cover"
                />

                <span className="text-xs text-white/90 sm:text-sm">
                  {player.country || "Indonesia"}
                </span>
              </div>

              <p className="mt-1 text-xs text-white/80 sm:text-sm">
                {categoryNames[player.category] || "Atlet Bulutangkis"}
              </p>
            </div>

            <div className="shrink-0">
              <div className="w-28 rounded-xl border border-white/10 bg-[#10202D]/80 px-4 py-3 text-center text-white sm:w-32 sm:px-5 lg:w-34">
                <p className="text-[10px] font-medium tracking-wide text-white/70 sm:text-xs">
                  WORLD RANK
                </p>

                <p className="mt-1 text-2xl font-bold sm:text-3xl">
                  #{player.worldRank ?? "-"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}