import { babKosong, langkahBerikutnyaDetail } from "@/lib/skripsi.js";
import { skorKesiapan } from "@/lib/siap.js";
import { Badge, GlassCard, NeuButton } from "./ui.jsx";

export default function Ringkasan({ project, onPilih, petaTab = {}, className = "" }) {
  const revisiTerbuka = project.revisions.filter((r) => !r.done).length;
  const tenggatAktif = project.tasks.filter((t) => !t.done && t.due_at != null).length;
  const kosong = babKosong(project.documents);
  const langkah = langkahBerikutnyaDetail(project);
  const siap = skorKesiapan(project);

  return (
    <GlassCard className={className}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-bold text-slate-900">Ringkasan</h2>
        <Badge tone={siap.skor >= 80 ? "green" : siap.skor >= 50 ? "amber" : "red"}>
          Kesiapan sidang {siap.skor}% · {siap.label}
        </Badge>
        <Badge tone={revisiTerbuka ? "amber" : "green"}>{revisiTerbuka} revisi terbuka</Badge>
        <Badge tone={tenggatAktif ? "cyan" : "slate"}>{tenggatAktif} tenggat aktif</Badge>
        <Badge>{project.documents.length} berkas</Badge>
        <Badge tone={kosong.length ? "amber" : "green"}>
          {kosong.length ? `${kosong.length} bab tanpa berkas` : "semua bab ada berkas"}
        </Badge>
      </div>
      <div className="mt-3 flex flex-wrap items-start gap-3">
        <p className="min-w-0 flex-1 text-sm leading-relaxed text-slate-700">
          <span className="font-semibold text-slate-900">Langkah berikutnya: </span>
          {langkah.pesan}
        </p>
        {onPilih && (
          <NeuButton onClick={() => onPilih(langkah.tab)} className="shrink-0 !px-3 !py-1.5 text-xs">
            Buka {petaTab[langkah.tab]?.label ?? "bagiannya"} →
          </NeuButton>
        )}
      </div>
    </GlassCard>
  );
}
