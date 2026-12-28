import { Link } from 'react-router-dom';

export type Signed = { name: string; word: string; town?: string | null; signature?: string | null; name_color?: string | null; wall_id?: string };

export function SignatureTile({ s, large = false }: { s: Signed; large?: boolean }) {
  const tile = (
    <figure className="m-0">
      <div className={`flex items-center justify-center rounded-[1.75rem] bg-white p-4 ring-1 ring-black/5 ${large ? 'aspect-[2/1]' : 'aspect-[4/3]'}`}>
        {s.signature ? <img src={s.signature} alt={`${s.name}’s signature`} className="h-full w-full object-contain" />
          : <span className="text-3xl italic" style={{ color: s.name_color || '#111111' }}>{s.name}</span>}
      </div>
      <figcaption className="px-2 pt-2 text-left">
        <p className="text-sm font-semibold tracking-tight text-foreground">{s.name}</p>
        <p className="text-xs text-muted-foreground">{s.town ? `${s.word}, ${s.town}` : s.word}</p>
      </figcaption>
    </figure>
  );
  return s.wall_id && !large ? <Link to={`/signouts/${s.wall_id}`} className="block">{tile}</Link> : tile;
}
