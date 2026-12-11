
import Image from "next/image";
import Link from "next/link";
import { Player } from "@/lib/players";
import { createPlayerSlug } from "@/lib/playerSlug";

interface TeamMember {
  id: number;
  name: string;
  image: string | null;
}

interface PlayerCardProps {
  player: Player;
  teamMembers?: TeamMember[];
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337"
).replace(/\/$/, "");

function getImageUrl(image?: string | null) {
  if (!image) return "/shutter.png";

  if (image.startsWith("http")) return image;

  if (image.startsWith("/uploads/") || image.startsWith("uploads/")) {
    return `${API_URL}/${image.replace(/^\/+/, "")}`;
  }

  return image;
}

export function PlayerCard({
  player,
  teamMembers = [],
}: PlayerCardProps) {
  const members = teamMembers.length > 0 ? teamMembers : [
    {
      id: Number(player.id),
      name: player.name,
      image: player.image || null,
    },
  ];

  const isDoubles = members.length > 1;

  const displayName = members
    .map((member) => member.name)
    .join(" / ");

  const profileSlug = createPlayerSlug(player.name, player.id);

  return (
    <div className="flex h-[215px] min-w-0 flex-col items-center overflow-hidden rounded-[9px] bg-white px-2 pt-3 shadow-[0_2px_9px_rgba(0,0,0,0.16)] sm:h-[225px] sm:px-3 sm:pt-4">
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border border-[#E5E7EB] sm:h-24 sm:w-24 lg:h-[102px] lg:w-[102px]">
        {isDoubles ? (
          <div className="absolute inset-0 flex">
            {members.slice(0, 2).map((member) => (
              <div
                key={member.id}
                className="relative h-full w-1/2 overflow-hidden"
              >
                <Image
                  src={getImageUrl(member.image)}
                  alt={member.name}
                  fill
                  unoptimized
                  sizes="51px"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        ) : (
          <Image
            src={getImageUrl(members[0]?.image)}
            alt={members[0]?.name || player.name}
            fill
            unoptimized
            sizes="(max-width: 640px) 80px, (max-width: 1024px) 96px, 102px"
            className="object-cover"
          />
        )}
      </div>

      <h2 className="mt-2 line-clamp-2 w-full break-words text-center text-xs font-semibold leading-snug text-[#263D50] sm:mt-3 sm:text-[13px]">
        {displayName}
      </h2>

      <div className="mt-1 flex items-center justify-center gap-1">
        <Image
          src="/indo.png"
          alt="Indonesia"
          width={14}
          height={10}
          className="shrink-0 object-cover"
        />
        <span className="text-[9px] text-[#9BA3AA]">
          {player.country || "Indonesia"}
        </span>
      </div>

      <p className="mt-0.5 text-center text-[9px] text-[#263D50]">
        {getCategoryName(player.category)}
      </p>

      <Link
        href={`/pemain/${profileSlug}`}
        className="mt-2 text-[10px] font-semibold text-[#914747] hover:underline"
      >
        Lihat Profil →
      </Link>
    </div>
  );
}

function getCategoryName(category: Player["category"]) {
  const categories: Record<Player["category"], string> = {
    "tunggal-putra": "Tunggal Putra",
    "tunggal-putri": "Tunggal Putri",
    "ganda-putra": "Ganda Putra",
    "ganda-putri": "Ganda Putri",
    "ganda-campuran": "Ganda Campuran",
  };

  return categories[category];
}
