import OperatorAvatar from '@/components/OperatorAvatar';
import { capitalizeName } from '@/lib/names';

// "Your project manager" (or "managers" when two operators run the project), with a face for each.
export default function ProjectManagerCard({ names }: { names: string[] }) {
    if (names.length === 0) return null;
    const many = names.length > 1;

    return (
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <span className="flex shrink-0 -space-x-3">
                {names.map((name) => (
                    <OperatorAvatar key={name} name={name} className={many ? 'h-12 w-12' : 'h-14 w-14'} />
                ))}
            </span>
            <span className="min-w-0">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {many ? 'Your project managers' : 'Your project manager'}
                </span>
                <span className="block text-base font-semibold text-slate-900">{names.map(capitalizeName).join(' & ')}</span>
            </span>
        </div>
    );
}
