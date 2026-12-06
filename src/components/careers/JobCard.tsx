import { ArrowRight } from 'lucide-react';
import { OPPORTUNITY_TYPE_LABELS, WORK_SCHEDULE_LABELS } from '../../data/careers';
import type { JobPostingRecord } from '../../types/erp';
import { SmartLink } from '../SmartLink';

export function JobCard({ job }: { job: JobPostingRecord }) {
  const oppLabel = OPPORTUNITY_TYPE_LABELS[job.opportunityType] || job.opportunityType;
  const scheduleLabel = WORK_SCHEDULE_LABELS[job.workSchedule] || job.workSchedule;

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5 transition-colors hover:border-[#123E68]/50">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium tabular-nums">
          <span className="font-mono text-[#123E68] font-semibold">{job.code}</span>
          <span aria-hidden="true">·</span>
          <span>{oppLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{scheduleLabel}</span>
        </div>

        <h3 className="text-lg font-bold text-[#0B1F3A] leading-snug">{job.title}</h3>

        <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">{job.description}</p>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 pt-2 border-t border-slate-100 text-xs">
          <div>
            <dt className="text-slate-400">Área</dt>
            <dd className="font-semibold text-[#0B1F3A] truncate">{job.department}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Localização</dt>
            <dd className="font-semibold text-[#0B1F3A] truncate">{job.location}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Escolaridade</dt>
            <dd className="font-medium text-slate-700 truncate">{job.educationLevel}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Data limite</dt>
            <dd className="font-mono font-medium text-slate-700 tabular-nums">
              {job.closingDate || 'A definir'}
            </dd>
          </div>
        </dl>
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
        <span className="text-xs text-slate-500 tabular-nums">
          {job.headcount > 1 ? `${job.headcount} vagas` : '1 vaga'}
        </span>
        <SmartLink
          to={`/carreiras/vaga/${job.slug}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#123E68] transition-colors whitespace-nowrap shrink-0"
        >
          <span>Ver detalhes</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </SmartLink>
      </div>
    </article>
  );
}
