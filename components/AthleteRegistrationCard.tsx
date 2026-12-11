"use client";

type Props = {
  registered: number;
  quota: number;
};

export function AthleteRegistrationCard({
  registered,
  quota,
}: Props) {
  const percentage =
    quota > 0
      ? Math.min((registered / quota) * 100, 100)
      : 0;

  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm">
      <div className="border-b border-[#D6D0D0] px-4 py-7 text-center">
        <h3 className="text-xl font-bold leading-7 text-[#243B4D]">
          ATLET
          <br />
          MENDAFTAR
        </h3>
      </div>

      <div className="bg-[#FAF8F8] px-4 py-7">
        <p className="text-center text-xl font-bold text-[#243B4D]">
          {registered}/{quota}
        </p>

        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-[#E7E5E5]">
          <div
            className="h-full rounded-full bg-[#914D4D] transition-all duration-500"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    </div>
  );
}