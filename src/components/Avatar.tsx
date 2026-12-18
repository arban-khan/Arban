import { useState } from 'react';
import { BadgeCheck } from 'lucide-react';

interface AvatarProps {
  src?: string | null;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  verified?: boolean;
}

const SIZE_MAP = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-20 h-20 text-xl',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({ src, name, size = 'md', verified = false }: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="relative inline-flex shrink-0">
      {src && !imgFailed ? (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`${SIZE_MAP[size]} rounded-2xl object-cover bg-slate-100 border border-slate-200/80`}
        />
      ) : (
        <div
          aria-label={name}
          className={`${SIZE_MAP[size]} rounded-2xl bg-gradient-to-br from-slate-800 to-indigo-950 text-white font-semibold flex items-center justify-center border border-slate-200/80`}
        >
          {getInitials(name)}
        </div>
      )}
      {verified && (
        <span
          title="Verified Tutor"
          className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow-sm border border-slate-100"
        >
          <BadgeCheck className="w-4 h-4 text-emerald-600" />
        </span>
      )}
    </div>
  );
}
