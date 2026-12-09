import type { SubTabItem } from '../types/navigation';

interface FloatingSubDockProps<T extends string> {
  items: SubTabItem<T>[];
  activeId: T;
  onSelect: (id: T) => void;
  ariaLabel: string;
}

/**
 * 컨텍스트 플로팅 서브 독 (2·3·4번 탭 선택 시에만 하단 메인 바 바로 위 8px 간격에 노출)
 * - 둥근 알약 형태(rounded-full), 불투명 다크 배경, safe-area-inset-bottom 준수
 */
export function FloatingSubDock<T extends string>({
  items,
  activeId,
  onSelect,
  ariaLabel,
}: FloatingSubDockProps<T>) {
  return (
    <div
      data-testid="floating-sub-dock"
      className="pointer-events-none fixed inset-x-0 z-40 px-3 bottom-[calc(65px+env(safe-area-inset-bottom,0px)+8px)]"
    >
      <div className="max-w-md mx-auto flex justify-center">
        <div
          role="tablist"
          aria-label={ariaLabel}
          className="pointer-events-auto inline-flex w-full items-center justify-between gap-1 rounded-full border border-slate-700/90 bg-slate-900 p-1 shadow-xl shadow-black/60"
        >
          {items.map((item) => {
            const active = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelect(item.id)}
                className={`flex-1 whitespace-nowrap rounded-full px-2 py-2 text-[11px] font-bold leading-none transition active:scale-95 ${
                  active
                    ? 'bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/30'
                    : 'text-slate-300 hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
