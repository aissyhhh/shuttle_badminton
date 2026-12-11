"use client";

import { useRef, useState } from "react";
import { FiUpload, FiCheckCircle, FiCheck, FiArrowLeft, FiArrowRight } from "react-icons/fi";
import { useRouter } from "next/navigation";
import { type TurnamenApi, type KelasTurnamenApi } from "@/lib/tournamentsApi";
import {
  createRegistration,
  uploadParticipantDocument,
  type PesertaPayload,
  type DokumenPeserta,
} from "@/lib/registrationApi";

type RegistrationType = "tunggal" | "ganda";

type SectorOption = {
  label: string;
  value: KelasTurnamenApi["sektor"];
};

interface RegistrationFormProps {
  tournament: TurnamenApi;
}

const MAX_FILE_SIZE = 2 * 1024 * 1024;

const TYPE_OPTIONS: {
  value: RegistrationType;
  label: string;
  hint: string;
}[] = [
  { value: "tunggal", label: "Tunggal", hint: "1 pemain" },
  { value: "ganda", label: "Ganda", hint: "2 pemain" },
];

const SECTOR_OPTIONS: Record<RegistrationType, SectorOption[]> = {
  tunggal: [
    { label: "Tunggal Putra", value: "Tunggal Putra" },
    { label: "Tunggal Putri", value: "Tunggal Putri" },
  ],
  ganda: [
    { label: "Ganda Putra", value: "Ganda Putra" },
    { label: "Ganda Putri", value: "Ganda Putri" },
    { label: "Ganda Campuran", value: "Ganda Campuran" },
  ],
};

type DocumentKey = "akta" | "kk" | "foto";

type Member = {
  id: string;
  gender: "" | "L" | "P";
  files: Record<DocumentKey, File | null>;
};

const emptyFiles = (): Record<DocumentKey, File | null> => ({
  akta: null,
  kk: null,
  foto: null,
});

const firstMember = (): Member => ({
  id: "member-0",
  gender: "",
  files: emptyFiles(),
});

const newMember = (): Member => ({
  id: crypto.randomUUID(),
  gender: "",
  files: emptyFiles(),
});

function resizeMembers(members: Member[], target: number): Member[] {
  if (members.length === target) return members;

  if (members.length > target) {
    return members.slice(0, target);
  }

  return [
    ...members,
    ...Array.from({ length: target - members.length }, newMember),
  ];
}

function getInputValue(container: HTMLElement, name: string): string {
  const element = container.querySelector<
    HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  >(`[name="${name}"]`);

  return element?.value.trim() ?? "";
}

function getSelectedFile(
  files: Member["files"],
  key: DocumentKey,
): File | null {
  return files[key];
}

export function RegistrationForm({ tournament }: RegistrationFormProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  const [type, setType] = useState<RegistrationType>("tunggal");
  const [members, setMembers] = useState<Member[]>([firstMember()]);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const slug = tournament.slug;

  const classes = tournament.kelas_turnamen ?? [];

  const lastStep = members.length - 1;
  const isLast = step === lastStep;

  const ageCategories = Array.from(
    new Set(
      classes
        .map((item) => item.kategori_usia?.trim())
        .filter((item): item is string => Boolean(item)),
    ),
  );

  function goTo(next: number) {
    setStep(next);
    setError("");

    formRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function validateStep(index: number): boolean {
    const container = formRef.current?.querySelector<HTMLElement>(
      `[data-step="${index}"]`,
    );

    if (!container) return true;

    const fields = Array.from(
      container.querySelectorAll<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >("input, select, textarea"),
    );

    for (const field of fields) {
      if (field.type === "radio" || field.type === "file") continue;

      if (!field.checkValidity()) {
        field.reportValidity();
        return false;
      }
    }

    const member = members[index];

    if (member && !member.gender) {
      setError(`Jenis kelamin peserta ${index + 1} belum dipilih.`);
      return false;
    }

    if (member) {
      const requiredDocuments: DocumentKey[] = ["akta", "kk", "foto"];

      for (const key of requiredDocuments) {
        if (!member.files[key]) {
          setError(
            `Dokumen ${key === "akta" ? "Akta Kelahiran" : key === "kk" ? "Kartu Keluarga" : "Foto Peserta"} pemain ${index + 1} belum diunggah.`,
          );
          return false;
        }
      }
    }

    setError("");
    return true;
  }

  function handleNext() {
    if (!validateStep(step)) return;
    goTo(step + 1);
  }

  function handleBack() {
    goTo(step - 1);
  }

  function handleTypeChange(next: RegistrationType) {
    setType(next);
    setStep(0);
    setError("");

    setMembers((previous) => resizeMembers(previous, next === "ganda" ? 2 : 1));
  }

  function setGender(id: string, gender: "L" | "P") {
    setMembers((previous) =>
      previous.map((member) =>
        member.id === id ? { ...member, gender } : member,
      ),
    );
  }

  function setFile(id: string, key: DocumentKey, file: File | null) {
    setMembers((previous) =>
      previous.map((member) =>
        member.id === id
          ? {
              ...member,
              files: {
                ...member.files,
                [key]: file,
              },
            }
          : member,
      ),
    );
  }

  function getSelectedClass(): KelasTurnamenApi | undefined {
    const form = formRef.current;

    const sector =
      form?.querySelector<HTMLSelectElement>('[name="sector"]')?.value;

    const age = form?.querySelector<HTMLSelectElement>('[name="umur"]')?.value;

    if (!sector || !age) return undefined;

    return classes.find(
      (item) => item.sektor === sector && item.kategori_usia === age,
    );
  }

  function buildParticipantPayload(index: number): PesertaPayload | null {
    const container = formRef.current?.querySelector<HTMLElement>(
      `[data-step="${index}"]`,
    );

    if (!container) return null;
    const education = getInputValue(container, "education");
    const gender = members[index].gender;

    if (!gender) return null;

    const contactContainer = formRef.current?.querySelector<HTMLElement>(
      `[data-step="${lastStep}"]`,
    );

    if (!contactContainer) return null;

    return {
      urutan_pemain: index + 1,

      nama_lengkap: getInputValue(container, "fullName"),
      nama_panggilan: getInputValue(container, "nickname"),
      jenis_kelamin: gender,

      tempat_lahir: getInputValue(container, "birthPlace"),
      tanggal_lahir: getInputValue(container, "birthDate"),
      nik: getInputValue(container, "nik"),

      alamat: getInputValue(contactContainer, "alamat"),
      nomor_tlp: getInputValue(contactContainer, "nomor_tlp"),
      email: getInputValue(contactContainer, "email"),
      pendidikan_terakhir: education,
      nama_klub: getInputValue(container, "club"),
      nama_pelatih: getInputValue(container, "coach"),

      nama_ayah: getInputValue(container, "fatherName"),
      pekerjaan_ayah: getInputValue(container, "fatherJob"),
      nomor_tlp_ayah: getInputValue(container, "fatherPhone"),

      nama_ibu: getInputValue(container, "motherName"),
      pekerjaan_ibu: getInputValue(container, "motherJob"),
      nomor_tlp_ibu: getInputValue(container, "motherPhone"),

      riwayat_pertandingan: getInputValue(container, "history"),

      pencapaian_tertinggi: getInputValue(container, "achievement"),
      foto_akte: "pending",
      foto_kk: "pending",
      foto_peserta: "pending",
    };
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isLast) {
      handleNext();
      return;
    }

    if (!validateStep(step)) return;

    if (type === "ganda" && members.length !== 2) {
      setError("Pendaftaran ganda harus terdiri dari 2 peserta.");
      return;
    }

    const selectedClass = getSelectedClass();

    if (!selectedClass) {
      setError(
        "Kelas pertandingan tidak ditemukan. Periksa sektor dan kategori usia.",
      );
      return;
    }

    const peserta = members
      .map((_, index) => buildParticipantPayload(index))
      .filter((item): item is PesertaPayload => item !== null);

    if (peserta.length !== members.length) {
      setError("Data peserta belum lengkap.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await createRegistration(
        tournament.id,
        selectedClass.id,
        peserta,
      );

      const pendaftaranId = result.data.pendaftaran.id;
      const createdParticipants = result.data.peserta;

      if (!pendaftaranId || createdParticipants.length !== members.length) {
        throw new Error(
          "Pendaftaran berhasil dibuat, tetapi respons data peserta tidak lengkap.",
        );
      }

      for (let index = 0; index < members.length; index++) {
        const participantId = createdParticipants[index]?.id;

        if (!participantId) {
          throw new Error(`ID peserta ${index + 1} tidak ditemukan.`);
        }

        const documents: {
          key: DocumentKey;
          tipe: DokumenPeserta;
        }[] = [
          { key: "akta", tipe: "foto_akte" },
          { key: "kk", tipe: "foto_kk" },
          { key: "foto", tipe: "foto_peserta" },
        ];

        for (const document of documents) {
          const file = getSelectedFile(members[index].files, document.key);

          if (!file) {
            throw new Error(`Dokumen peserta ${index + 1} belum lengkap.`);
          }

          await uploadParticipantDocument(
            pendaftaranId,
            participantId,
            document.tipe,
            file,
          );
        }
      }

      const query = new URLSearchParams({
        pendaftaran_id: String(pendaftaranId),
        kelas_turnamen_id: String(selectedClass.id),
      });

      peserta.forEach((item) => {
        query.append("peserta", item.nama_lengkap);
      });

      router.push(`/payment/${slug}?${query.toString()}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Pendaftaran gagal diproses.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit}>
      <div className="rounded-[14px] border border-[#D9E0E5] bg-white p-4 shadow-sm md:p-5">
        <div className="mb-5">
          <h1 className="text-[18px] font-bold text-[#263D50]">
            Formulir Pendaftaran Peserta
          </h1>

          <p className="mt-1 text-[10px] text-[#81909D]">
            Lengkapi data di bawah ini dengan benar sesuai dokumen resmi.
          </p>
        </div>

        <Stepper
          labels={members.map((_, index) => `Pemain ${index + 1}`)}
          current={step}
        />

        {members.map((member, index) => (
          <div
            key={member.id}
            data-step={index}
            hidden={index !== step}
            className="space-y-5"
          >
            {index === 0 && (
              <JenisSection
                type={type}
                onTypeChange={handleTypeChange}
                ageCategories={ageCategories}
                sectorOptions={SECTOR_OPTIONS[type]}
              />
            )}

            <MemberCard
              index={index}
              total={members.length}
              member={member}
              onGenderChange={(gender) => setGender(member.id, gender)}
              onFileChange={(key, file) => setFile(member.id, key, file)}
            />

            {index === lastStep && (
              <>
                <ContactSection />
                <ConsentSection />
              </>
            )}
          </div>
        ))}

        {error && (
          <p
            role="alert"
            className="mt-5 rounded-md border border-[#F5C2C2] bg-[#FFF5F5] px-3 py-2 text-[12px] text-[#C90000]"
          >
            {error}
          </p>
        )}

        <div className="mt-5 flex items-center justify-between gap-3">
          {step > 0 ? (
            <button
              type="button"
              onClick={handleBack}
              disabled={loading}
              className="inline-flex h-10 items-center gap-2 rounded-md border border-[#D7DFE5] bg-white px-5 text-[12px] font-semibold text-[#53697D] transition hover:border-[#E50909] hover:text-[#E50909] disabled:opacity-50"
            >
              <FiArrowLeft size={15} />
              Kembali
            </button>
          ) : (
            <span />
          )}

          {isLast ? (
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-[#E50909] px-7 text-[12px] font-semibold text-white transition hover:bg-[#C90000] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FiCheckCircle size={15} />
              {loading ? "Mengirim Pendaftaran..." : "Kirim Pendaftaran"}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-[#E50909] px-7 text-[12px] font-semibold text-white transition hover:bg-[#C90000]"
            >
              Lanjut ke Pemain {step + 2}
              <FiArrowRight size={15} />
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

/* ========================= STEPPER ========================= */

function Stepper({ labels, current }: { labels: string[]; current: number }) {
  return (
    <ol className="mb-5 flex items-center overflow-x-auto pb-1">
      {labels.map((label, index) => {
        const done = index < current;
        const active = index === current;

        return (
          <li key={index} className="flex items-center">
            <div className="flex items-center gap-2">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${
                  done || active
                    ? "bg-[#E50909] text-white"
                    : "border border-[#D7DFE5] bg-white text-[#81909D]"
                }`}
              >
                {done ? <FiCheck size={14} /> : index + 1}
              </span>

              <span
                className={`whitespace-nowrap text-[12px] ${
                  active ? "font-semibold text-[#263D50]" : "text-[#81909D]"
                }`}
              >
                {label}
              </span>
            </div>

            {index < labels.length - 1 && (
              <span
                className={`mx-3 h-px w-8 shrink-0 md:w-14 ${
                  done ? "bg-[#E50909]" : "bg-[#D7DFE5]"
                }`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function JenisSection({
  type,
  onTypeChange,
  ageCategories,
  sectorOptions,
}: {
  type: RegistrationType;
  onTypeChange: (next: RegistrationType) => void;
  ageCategories: string[];
  sectorOptions: SectorOption[];
}) {
  return (
    <section className="rounded-xl border border-[#D9E0E5] bg-white p-4 md:p-5">
      <SectionTitle title="Jenis Pendaftaran" />

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {TYPE_OPTIONS.map((option) => {
          const active = type === option.value;

          return (
            <label
              key={option.value}
              className={`flex cursor-pointer items-center gap-3 rounded-md border p-3 transition ${
                active
                  ? "border-[#E50909] bg-[#FFF5F5]"
                  : "border-[#D7DFE5] bg-white hover:border-[#E50909]"
              }`}
            >
              <input
                type="radio"
                name="registration-type"
                value={option.value}
                checked={active}
                onChange={() => onTypeChange(option.value)}
                className="radio-input"
              />

              <span>
                <span className="block text-[12px] font-semibold text-[#263D50]">
                  {option.label}
                </span>
                <span className="block text-[10px] text-[#81909D]">
                  {option.hint}
                </span>
              </span>
            </label>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <label className="field-label">
            Sektor yang didaftarkan <Required />
          </label>

          <select
            key={type}
            name="sector"
            required
            defaultValue=""
            className="field-input cursor-pointer"
          >
            <option value="" disabled>
              Pilih sektor
            </option>

            {sectorOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="field-label">
            Kategori kelompok umur <Required />
          </label>

          <select
            name="umur"
            required
            defaultValue=""
            className="field-input cursor-pointer"
            disabled={ageCategories.length === 0}
          >
            <option value="" disabled>
              {ageCategories.length > 0
                ? "Pilih kategori usia"
                : "Kategori belum tersedia"}
            </option>

            {ageCategories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          {ageCategories.length === 0 && (
            <p className="mt-1 text-[10px] text-[#C90000]">
              Data kategori usia belum tersedia pada kelas turnamen.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function ContactSection() {
  return (
    <section className="rounded-xl border border-[#D9E0E5] bg-white p-4 md:p-5">
      <SectionTitle title="Data Kontak & Alamat" />

      <div className="mt-5">
        <label className="field-label">
          Alamat lengkap tempat tinggal <Required />
        </label>

        <textarea
          name="alamat"
          rows={3}
          required
          placeholder="Jalan, RT/RW, Kelurahan, Kecamatan, Kota/Kabupaten, Provinsi, Kode Pos"
          className="mt-1.5 min-h-18.75 w-full resize-none rounded-md border border-[#D7DFE5] px-3 py-2.5 text-[13px] text-[#263D50] outline-none transition focus:border-[#E50909]"
        />
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Field
          name="nomor_tlp"
          label="Nomor telepon / WhatsApp aktif"
          required
          placeholder="08XXXXXXXXXX"
          type="tel"
        />

        <Field
          name="email"
          label="Alamat email aktif"
          required
          placeholder="nama@gmail.com"
          type="email"
        />
      </div>
    </section>
  );
}

/* ========================= PERSETUJUAN ========================= */

function ConsentSection() {
  return (
    <section className="rounded-xl border border-[#D9E0E5] bg-white p-4 md:p-5">
      <SectionTitle title="Persetujuan" />

      <div className="mt-4 space-y-3">
        <label className="flex cursor-pointer items-start gap-2.5 text-[11px] leading-5 text-[#687B8A]">
          <input type="checkbox" required className="checkbox-input" />
          <span>
            Saya menyatakan bahwa semua data yang saya isi adalah benar dan
            dapat dipertanggungjawabkan.
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-2.5 text-[11px] leading-5 text-[#687B8A]">
          <input type="checkbox" required className="checkbox-input" />
          <span>
            Saya telah membaca dan menyetujui{" "}
            <span className="font-semibold text-[#E50909]">
              Syarat & Ketentuan
            </span>{" "}
            yang berlaku.
          </span>
        </label>
      </div>
    </section>
  );
}

/* ========================= DATA PESERTA ========================= */

function MemberCard({
  index,
  total,
  member,
  onGenderChange,
  onFileChange,
}: {
  index: number;
  total: number;
  member: Member;
  onGenderChange: (gender: "L" | "P") => void;
  onFileChange: (key: DocumentKey, file: File | null) => void;
}) {
  function handleFile(
    key: DocumentKey,
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0] ?? null;

    if (!file) {
      onFileChange(key, null);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      alert("Ukuran file maksimal 2MB.");
      event.target.value = "";
      onFileChange(key, null);
      return;
    }

    onFileChange(key, file);
  }

  const genderName = `gender-${member.id}`;

  return (
    <section className="rounded-xl border border-[#D9E0E5] bg-white p-4 md:p-5">
      <SectionTitle title={`Data Pemain ${index + 1}`} />

      {total > 1 && (
        <p className="mt-1 pl-4 text-[11px] text-[#81909D]">
          Pemain {index + 1} dari {total}
        </p>
      )}

      <SubTitle title="Data diri" first />

      <div className="mt-3 grid gap-x-4 gap-y-4 md:grid-cols-6">
        <Field
          name="fullName"
          label="Nama lengkap"
          required
          placeholder="Masukkan nama lengkap"
          className="md:col-span-2"
        />

        <Field
          name="nickname"
          label="Nama panggilan"
          required
          placeholder="Masukkan nama panggilan"
          className="md:col-span-2"
        />

        <div className="md:col-span-2">
          <label className="field-label">
            Jenis Kelamin <Required />
          </label>

          <div className="mt-2 flex h-9.5 items-center gap-5">
            <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[#6C7D8B]">
              <input
                type="radio"
                name={genderName}
                value="L"
                checked={member.gender === "L"}
                onChange={() => onGenderChange("L")}
                className="radio-input"
              />
              Laki-laki
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[#6C7D8B]">
              <input
                type="radio"
                name={genderName}
                value="P"
                checked={member.gender === "P"}
                onChange={() => onGenderChange("P")}
                className="radio-input"
              />
              Perempuan
            </label>
          </div>
        </div>

        <Field
          name="birthPlace"
          label="Tempat lahir"
          required
          placeholder="Masukkan tempat lahir"
          className="md:col-span-3"
        />

        <Field
          name="birthDate"
          label="Tanggal lahir"
          required
          type="date"
          className="md:col-span-3"
        />

        <Field
          name="nik"
          label="Nomor Induk Kependudukan (NIK)"
          required
          placeholder="Masukkan NIK (16 Digit)"
          className="md:col-span-3"
        />
      </div>

      <SubTitle title="Pendidikan & klub" />

      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Field
          name="education"
          label="Pendidikan terakhir"
          required
          placeholder="Contoh: SMA / SMK"
        />

        <Field
          name="club"
          label="Nama Klub / PB"
          placeholder="Masukkan nama klub (opsional)"
        />

        <Field
          name="coach"
          label="Nama pelatih / penanggung jawab"
          placeholder="Masukkan nama pelatih (opsional)"
        />
      </div>

      <SubTitle title="Orang tua / wali" />

      <div className="mt-3 space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <Field
            name="fatherName"
            label="Nama lengkap ayah"
            required
            placeholder="Masukkan nama ayah"
          />

          <Field
            name="fatherJob"
            label="Pekerjaan ayah"
            required
            placeholder="Masukkan pekerjaan ayah"
          />

          <Field
            name="fatherPhone"
            label="Nomor telepon ayah"
            required
            placeholder="08XXXXXXXXXX"
            type="tel"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Field
            name="motherName"
            label="Nama lengkap ibu / wali"
            required
            placeholder="Masukkan nama ibu / wali"
          />

          <Field
            name="motherJob"
            label="Pekerjaan ibu / wali"
            required
            placeholder="Masukkan pekerjaan ibu / wali"
          />

          <Field
            name="motherPhone"
            label="Nomor telepon ibu / wali"
            required
            placeholder="08XXXXXXXXXX"
            type="tel"
          />
        </div>
      </div>

      <SubTitle title="Prestasi bulutangkis (jika ada)" />

      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <TextareaField
          name="history"
          label="Riwayat kejuaraan yang telah diikuti"
          placeholder="Tuliskan riwayat kejuaraan (jika ada)"
        />

        <TextareaField
          name="achievement"
          label="Peringkat atau pencapaian tertinggi"
          placeholder="Contoh: Juara 1 Kejuaraan, Semifinal, dll."
        />
      </div>

      <SubTitle title="Dokumen pendukung" />

      <p className="mt-2 text-[11px] text-[#6C7D8B]">
        Unggah dokumen dalam format JPG/PNG/PDF dengan ukuran maksimal 2MB per
        file.
      </p>

      <div className="mt-3 grid gap-4 md:grid-cols-3">
        <FileDrop
          id={`${member.id}-akta`}
          title="Scan / Foto Akta Kelahiran"
          required
          fileName={member.files.akta?.name}
          onChange={(event) => handleFile("akta", event)}
        />

        <FileDrop
          id={`${member.id}-kk`}
          title="Scan / Foto Kartu Keluarga (KK)"
          required
          fileName={member.files.kk?.name}
          onChange={(event) => handleFile("kk", event)}
        />

        <FileDrop
          id={`${member.id}-foto`}
          title="Pasfoto / Foto seluruh badan"
          required
          accept=".jpg,.jpeg,.png"
          hint="JPG atau PNG • Maks. 2MB"
          fileName={member.files.foto?.name}
          onChange={(event) => handleFile("foto", event)}
        />
      </div>
    </section>
  );
}

/* ========================= KOMPONEN KECIL ========================= */

function SectionTitle({ title }: { title: string }) {
  return (
    <h2 className="border-l-4 border-[#E50909] pl-3 text-[17px] font-bold text-[#263D50]">
      {title}
    </h2>
  );
}

function SubTitle({
  title,
  first = false,
}: {
  title: string;
  first?: boolean;
}) {
  return (
    <h3
      className={`text-[13px] font-semibold text-[#263D50] ${
        first ? "mt-5" : "mt-6 border-t border-[#E6EBEF] pt-4"
      }`}
    >
      {title}
    </h3>
  );
}

function Required() {
  return <span className="text-[#E50909]">*</span>;
}

function Field({
  name,
  label,
  placeholder,
  type = "text",
  required = false,
  className = "",
}: {
  name: string;
  label: string;
  placeholder?: string;
  type?: string;
  required?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="field-label">
        {label} {required && <Required />}
      </label>

      <input
        name={name}
        type={type}
        placeholder={placeholder}
        required={required}
        className="field-input"
      />
    </div>
  );
}

function TextareaField({
  name,
  label,
  placeholder,
}: {
  name: string;
  label: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="field-label">{label}</label>

      <textarea
        name={name}
        rows={3}
        placeholder={placeholder}
        className="mt-1.5 min-h-22.5 w-full resize-none rounded-md border border-[#D7DFE5] px-3 py-2.5 text-[13px] text-[#263D50] outline-none transition focus:border-[#E50909]"
      />
    </div>
  );
}

function FileDrop({
  id,
  title,
  required = false,
  fileName,
  accept = ".jpg,.jpeg,.png,.pdf",
  hint = "JPG, PNG atau PDF • Maks. 2MB",
  onChange,
}: {
  id: string;
  title: string;
  required?: boolean;
  fileName?: string;
  accept?: string;
  hint?: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  const selected = Boolean(fileName);

  return (
    <div>
      <p className="text-[12px] font-semibold text-[#263D50]">
        {title} {required && <Required />}
      </p>

      <label
        htmlFor={id}
        className={`mt-2 flex cursor-pointer items-center gap-3 rounded-[8px] border border-dashed p-4 transition ${
          selected
            ? "border-[#20A653] bg-[#F4FBF6]"
            : "border-[#CBD5DC] bg-[#FAFBFC] hover:border-[#E50909] hover:bg-[#FFF8F8]"
        }`}
      >
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
            selected
              ? "bg-[#EAF8EF] text-[#20A653]"
              : "bg-[#FFF0F0] text-[#E50909]"
          }`}
        >
          {selected ? <FiCheckCircle size={18} /> : <FiUpload size={18} />}
        </div>

        <div className="min-w-0">
          {selected ? (
            <>
              <p className="truncate text-[11px] font-semibold text-[#20A653]">
                {fileName}
              </p>
              <p className="mt-0.5 text-[9px] text-[#8A98A4]">
                File berhasil dipilih
              </p>
            </>
          ) : (
            <>
              <p className="text-[11px] font-semibold text-[#53697D]">
                Pilih file
              </p>
              <p className="mt-0.5 text-[9px] text-[#9AA7B2]">{hint}</p>
            </>
          )}
        </div>
      </label>

      <input
        id={id}
        type="file"
        accept={accept}
        required={required}
        onChange={onChange}
        className="file-input"
      />
    </div>
  );
}
