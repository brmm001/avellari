import { requireAdminSession } from "@/lib/auth";
import { pool } from "@/db";
import { prospectSchema, scoreProspect, partnershipDraft, stages } from "@/lib/commercial-prospects";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

export const dynamic = "force-dynamic";
const path = "/admin/prospeccao";
const labels: Record<string,string> = {NEW:"Novo",QUALIFIED:"Qualificado",CONTACTED:"Contatado",REPLIED:"Respondeu",PARTNER:"Parceiro",LOST:"Perdido",OPT_OUT:"Não contatar"};

async function authorized() {
  const auth = await requireAdminSession({allowedRoles:["COMMERCIAL"]});
  if (!auth.ok) redirect("/admin");
  return auth.session;
}
async function importProspects(form:FormData) {
  "use server";
  await authorized();
  const raw = String(form.get("data") || "");
  if (raw.length > 500000) redirect(path+"?result=invalid");
  let data: unknown;
  try { data=JSON.parse(raw); } catch { redirect(path+"?result=invalid"); }
  const parsed=z.array(prospectSchema).min(1).max(100).safeParse(data);
  if (!parsed.success) redirect(path+"?result=invalid");
  const client=await pool.connect();
  try {
    await client.query("BEGIN");
    for(const p of parsed.data) {
      await client.query(`INSERT INTO commercial_prospects
        (company,website,source_url,category,region,email,phone,doctors_estimate,payment_days,evidence,score)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
        ON CONFLICT (website) DO NOTHING`,
        [p.company,p.website,p.sourceUrl,p.category,p.region,p.email||null,p.phone||null,p.doctorsEstimate??null,p.paymentDays??null,p.evidence||null,scoreProspect(p)]);
    }
    await client.query("COMMIT");
  } catch (e) { await client.query("ROLLBACK"); throw e; } finally {client.release();}
  revalidatePath(path);
  redirect(path+"?result=imported");
}
async function updateProspect(form:FormData) {
  "use server";
  await authorized();
  const parsed=z.object({id:z.string().uuid(),stage:z.enum(stages),permission:z.string().max(500),notes:z.string().max(2000),followup:z.string().refine(v=>v===""||/^\d{4}-\d{2}-\d{2}$/.test(v))}).safeParse({
    id:form.get("id"),stage:form.get("stage"),permission:form.get("permission"),notes:form.get("notes"),followup:form.get("followup")
  });
  if(!parsed.success) redirect(path+"?result=invalid");
  const p=parsed.data;
  await pool.query(`UPDATE commercial_prospects SET stage=$2,contact_permission=$3,notes=$4,next_followup=$5,updated_at=now()
    WHERE id=$1 AND stage <> 'OPT_OUT'`,[p.id,p.stage,p.stage==="OPT_OUT"?null:p.permission.trim()||null,p.notes,["OPT_OUT","PARTNER","LOST"].includes(p.stage)?null:p.followup||null]);
  revalidatePath(path);
}
type Row={id:string; company:string;website:string;source_url:string;category:string;region:string;email:string|null;phone:string|null;doctors_estimate:number|null;payment_days:number|null;evidence:string|null;score:number;stage:string;contact_permission:string|null;notes:string;followup:string|null;due:boolean};
export default async function Prospeccao({searchParams}:{searchParams:Promise<{result?:string}>}) {
  await authorized();
  const result=(await searchParams).result;
  let rows:Row[];
  try {
    rows=(await pool.query<Row>(`SELECT *,to_char(next_followup,'YYYY-MM-DD') AS followup,COALESCE(next_followup<=CURRENT_DATE,false) AS due
      FROM commercial_prospects ORDER BY CASE WHEN stage IN ('OPT_OUT','LOST','PARTNER') THEN 1 ELSE 0 END,
      CASE WHEN next_followup<=CURRENT_DATE THEN 0 ELSE 1 END, score DESC,created_at DESC LIMIT 200`)).rows;
  } catch(e) {
    if ((e as {code?:string}).code==="42P01") return <main className="p-8"><h1>Prospecção B2B</h1><p>Execute a migração comercial antes de utilizar este módulo.</p></main>;
    throw e;
  }
  const counts=(await pool.query<{stage:string;count:string}>("SELECT stage,count(*)::text AS count FROM commercial_prospects GROUP BY stage")).rows;
  return <main className="mx-auto max-w-6xl space-y-6 p-6">
    <a href="/admin" className="underline">Voltar ao painel</a>
    <h1 className="text-3xl font-bold">Prospecção B2B | Avellari</h1>
    <p>Parceiros que concentram médicos. Nenhuma mensagem é enviada automaticamente.</p>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{stages.map(s=><div key={s} className="rounded border p-3">{labels[s]}: <strong>{counts.find(c=>c.stage===s)?.count||0}</strong></div>)}</div>
    <form action={importProspects} className="space-y-3 rounded border p-4">
      <h2 className="font-bold">Importar pesquisa verificada (até 100 empresas)</h2>
      <p>Campos: company, website, sourceUrl, category, region, email, phone, doctorsEstimate, paymentDays, evidence. Categorias: ESCALAS, CONTABILIDADE, COOPERATIVA, COMUNIDADE, PAGADOR, OUTRO.</p>
      <textarea name="data" required rows={6} className="w-full rounded border bg-transparent p-2" placeholder='[{"company":"Nome","website":"https://empresa.example","sourceUrl":"https://empresa.example/contato","category":"ESCALAS","region":"Curitiba/PR"}]'/>
      <button className="rounded border px-4 py-2">Importar e classificar</button>
      {result==="invalid"&&<p role="alert">Dados inválidos. Confira os campos, URLs e evidências.</p>}
      {result==="imported"&&<p role="status">Importação concluída. Domínios duplicados foram ignorados.</p>}
    </form>
    <p>Exibindo até 200 oportunidades. Pendências de follow-up primeiro; depois, maior pontuação.</p>
    {rows.map(r=><article key={r.id} className="space-y-3 rounded border p-4">
      <h2 className="text-xl font-bold">{r.company} · {r.score}/100</h2>
      <p>{r.region} · {r.category} · {labels[r.stage]} {r.due&&!["OPT_OUT","PARTNER","LOST"].includes(r.stage)?" · Follow-up pendente":""}</p>
      <p>{r.doctors_estimate??"Base não informada"} · Prazo: {r.payment_days===null?"não informado":r.payment_days+" dias"}</p>
      <p>{r.email||"Sem e-mail"} · {r.phone||"Sem telefone"} · <a className="underline" href={r.source_url} target="_blank" rel="noreferrer">Fonte</a></p>
      {r.evidence&&<p>{r.evidence}</p>}
      {r.stage==="OPT_OUT"?<p>Contato bloqueado. Não enviar mensagens.</p>:<form action={updateProspect} className="grid gap-2">
        <input type="hidden" name="id" value={r.id}/>
        <label>Status <select name="stage" defaultValue={r.stage} className="rounded border bg-transparent p-1">{stages.map(s=><option key={s} value={s}>{labels[s]}</option>)}</select></label>
        <label>Próximo contato <input type="date" name="followup" defaultValue={r.followup||""} className="rounded border bg-transparent p-1"/></label>
        <label>Evidência de autorização/base aplicável para contato <input name="permission" maxLength={500} defaultValue={r.contact_permission||""} className="w-full rounded border bg-transparent p-2"/></label>
        <textarea name="notes" maxLength={2000} defaultValue={r.notes} placeholder="Histórico e resposta" className="rounded border bg-transparent p-2"/>
        <button className="rounded border p-2">Salvar acompanhamento</button>
      </form>}
      {!["OPT_OUT","PARTNER","LOST"].includes(r.stage)&&r.contact_permission&&r.email&&<a className="underline" href={"mailto:"+encodeURIComponent(r.email)+"?subject="+encodeURIComponent("Parceria institucional | Avellari")+"&body="+encodeURIComponent(partnershipDraft(r.company))}>Abrir rascunho de e-mail autorizado</a>}
      {!["OPT_OUT","PARTNER","LOST"].includes(r.stage)&&<p className="text-sm">WhatsApp: use apenas canais e atividades permitidos; envio automático desativado.</p>}
    </article>)}
  </main>;
}
