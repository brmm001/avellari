import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F1EA]">
      <Header />
      <main className="mx-auto flex max-w-3xl flex-1 flex-col justify-center px-4 py-20 sm:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C4A875]">
          Erro 404
        </p>
        <h1 className="font-editorial mt-2 text-4xl font-semibold text-[#12382F] sm:text-5xl">
          Página não encontrada.
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-[#55615D]">
          O endereço solicitado não existe ou foi consolidado em uma URL
          atualizada. Você pode simular sua antecipação diretamente na página
          inicial ou explorar nossos conteúdos e ferramentas gratuitas.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/"
            className="bg-[#12382F] px-6 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#0B241E]"
          >
            Ir para o simulador
          </Link>
          <Link
            href="/ferramentas"
            className="border border-[#12382F]/25 px-6 py-3 text-sm font-medium text-[#12382F] hover:border-[#12382F]"
          >
            Ferramentas gratuitas
          </Link>
          <Link
            href="/insights"
            className="border border-[#12382F]/25 px-6 py-3 text-sm font-medium text-[#12382F] hover:border-[#12382F]"
          >
            Avellari Insights
          </Link>
          <Link
            href="/acompanhar"
            className="border border-[#12382F]/25 px-6 py-3 text-sm font-medium text-[#12382F] hover:border-[#12382F]"
          >
            Acompanhar solicitação
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
