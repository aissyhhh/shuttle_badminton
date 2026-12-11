import { notFound } from "next/navigation";
import { RegistrationPayment } from "@/components/RegistrationPayment";
import { getTournamentBySlug } from "@/lib/tournamentsApi";

interface PageProps { params: Promise<{ slug: string }> }

export default async function PaymentRoute({ params }: PageProps) {
    const { slug } = await params;
    let tournament;

    try {
        tournament = await getTournamentBySlug(slug);
    } catch {
        notFound();
    }

    return <RegistrationPayment tournament={tournament} />;
}