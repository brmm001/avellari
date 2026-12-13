import Link from "next/link";
import { AnticipationFlow } from "@/components/AnticipationFlow";
import { SITE_URL } from "@/lib/entity";

export const metadata = {
  title: "Antecipação de plantão médico | Avellari",
  description: "Compare o valor do plantão com o valor líquido estimado ao antecipar o recebimento.",
  alternates: { canonical: SITE_URL + "/plantao" }
};

export default function Plantao() {
  const invite = SITE_URL + "/plantao?utm_source=colega&utm_medium=indicacao&utm_campaign=plantao_pr";
  return <main className="min-h-screen bg-[#F4F1EA] text-[#12382F]">
    <header className="max-w-6xl mx-auto flex justify-between items-center p-5 border-b border-[#12382F]/20">
      <Link href="/" className="font-serif text-3xl">Avellari</Link>
      <Link href="/como-funciona" className="text-sm underline">Como funciona</Link>
    </header>
    <div className="mx-auto max-w-6xl px-4 py-6 lg:py-16 grid gap-6 lg:gap-14 lg:grid-cols-2 items-start">
      <section className="lg:pt-10">
        <p className="text-xs tracking-widest uppercase">Plantões médicos</p>
        <h1 className="mt-3 font-serif text-4xl lg:text-6xl">Fez o plantão. Quanto receberia se antecipasse?</h1>
        <p className="mt-4 lg:text-lg">Informe o valor e o prazo até o pagamento. Confira o custo e o valor líquido estimado antes de decidir.</p>
        <p className="mt-3 text-sm">Simulação sem compromisso. Aprovação e condições finais sujeitas à análise do recebível.</p>
      </section>
      <AnticipationFlow initialDays={60} />
      <aside className="lg:col-span-2 py-6 border-t border-[#12382F]/20 flex flex-wrap gap-5 text-sm underline">
        <a target="_blank" rel="noopener noreferrer" href={"https://wa.me/?text="+encodeURIComponent("Quer comparar o custo de antecipar um plantão? Veja o simulador da Avellari: "+invite)}>Compartilhar simulador com um colega</a>
        <Link href="/documentos-necessarios">Documentos</Link>
        <Link href="/politica-de-privacidade">Privacidade</Link>
        <Link href="/termos-de-uso">Termos</Link>
      </aside>
    </div>
  </main>;
}
