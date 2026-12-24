import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Layers,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  ACCENT_COLOR_SWATCHES,
  BASE_COLOR_SWATCHES,
  DEFAULT_CAKE_CONFIG,
  DRIP_OPTIONS,
  FILLING_OPTIONS,
  FROSTING_OPTIONS,
  PIPING_OPTIONS,
  PLAQUE_OPTIONS,
  SHAPE_OPTIONS,
  SIZE_OPTIONS,
  SPONGE_OPTIONS,
  STAND_OPTIONS,
  TOPPING_OPTIONS,
  calculateCakePrice,
  describeCakeSummary,
  formatPrice,
  getCakeServings,
} from '../data/catalog';
import type { CakeConfig, CameraPreset, SavedDesign, ToppingId } from '../types/cake';
import { CakeCanvas3D, type CakeCanvasHandle } from './CakeCanvas3D';
import { SafeImage } from './SafeImage';

type StudioTab = 'shape' | 'flavor' | 'colors' | 'decor' | 'text';

interface CakeStudioProps {
  config: CakeConfig;
  savedDesigns: SavedDesign[];
  onChange: (next: CakeConfig) => void;
  onAddToCart: (config: CakeConfig, thumbnail: string | null) => void;
  onSaveDesign: (config: CakeConfig, thumbnail: string | null) => void;
  onDeleteSaved: (id: string) => void;
}

const STUDIO_TABS: { id: StudioTab; label: string }[] = [
  { id: 'shape', label: 'الشكل والطبقات' },
  { id: 'flavor', label: 'النوع والنكهة' },
  { id: 'colors', label: 'الألوان والكريمة' },
  { id: 'decor', label: 'التزيين' },
  { id: 'text', label: 'الكتابة' },
];

const CAMERA_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'angle', label: 'زاوية' },
  { id: 'front', label: 'أمامي' },
  { id: 'top', label: 'علوي' },
  { id: 'detail', label: 'تفصيل' },
];

export function CakeStudio({
  config,
  savedDesigns,
  onChange,
  onAddToCart,
  onSaveDesign,
  onDeleteSaved,
}: CakeStudioProps) {
  const canvasRef = useRef<CakeCanvasHandle | null>(null);
  const [activeTab, setActiveTab] = useState<StudioTab>('shape');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('angle');
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  const [exploded, setExploded] = useState(0);
  const [showSaved, setShowSaved] = useState(false);

  const price = calculateCakePrice(config);
  const servings = getCakeServings(config);

  // Keyboard shortcut H to toggle dock visibility (when not typing in an input)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'h' || e.key === 'H' || e.key === 'أ') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const update = <K extends keyof CakeConfig>(key: K, value: CakeConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  const toggleTopping = (id: ToppingId) => {
    const exists = config.toppings.includes(id);
    const next = exists ? config.toppings.filter((t) => t !== id) : [...config.toppings, id];
    update('toppings', next);
  };

  const selectCamera = (preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraTrigger((n) => n + 1);
  };

  const handleAdd = () => {
    const snap = canvasRef.current?.captureSnapshot() ?? null;
    onAddToCart(config, snap);
  };

  const handleSave = () => {
    const snap = canvasRef.current?.captureSnapshot() ?? null;
    onSaveDesign(config, snap);
  };

  const handleReset = () => {
    onChange({ ...DEFAULT_CAKE_CONFIG });
    setExploded(0);
    selectCamera('angle');
  };

  return (
    <main className="relative h-[calc(100dvh-64px)] w-full overflow-hidden bg-[#EFEFF2]">
      {/* Unobstructed Full-Viewport 3D Canvas */}
      <CakeCanvas3D
        ref={canvasRef}
        config={config}
        cameraPreset={cameraPreset}
        cameraTrigger={cameraTrigger}
        autoRotate={autoRotate}
        exploded={exploded}
        mode="designer"
        className="absolute inset-0"
      />

      {/* Top-Start (Right in RTL) Summary & Order Action — solid surface, no backdrop-blur */}
      <div className="absolute top-3 right-3 sm:top-5 sm:right-5 z-20 flex flex-wrap items-center gap-3 rounded-xl bg-white/95 border border-[#E3E2E8] px-4 py-2.5 shadow-xs max-w-[calc(100vw-24px)]">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2.5">
            <span className="text-lg font-semibold text-[#17141A] tabular-nums whitespace-nowrap">
              {formatPrice(price)}
            </span>
            <span className="text-xs text-[#5C5763] whitespace-nowrap">
              تكفي ~{servings} شخصاً
            </span>
          </div>
          <p className="hidden sm:block text-xs text-[#5C5763] truncate max-w-[260px]">
            {describeCakeSummary(config)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            title="حفظ التصميم"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#D8D6DF] bg-white text-[#17141A] transition-colors hover:border-[#17141A] shrink-0 cursor-pointer"
          >
            <Bookmark className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6B1D3A] px-4 text-sm font-medium text-white transition-colors hover:bg-[#53152C] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>أضف للسلة</span>
          </button>
        </div>
      </div>

      {/* Top-End (Left in RTL) Camera & View Controls — solid surface, no backdrop-blur */}
      <div className="hidden md:flex absolute top-5 left-5 z-20 items-center gap-1.5 rounded-xl bg-white/95 border border-[#E3E2E8] p-1.5 shadow-xs">
        {CAMERA_PRESETS.map((cam) => (
          <button
            key={cam.id}
            type="button"
            onClick={() => selectCamera(cam.id)}
            className={`h-8 px-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              cameraPreset === cam.id
                ? 'bg-[#17141A] text-white'
                : 'text-[#5C5763] hover:text-[#17141A] hover:bg-[#F1F1F4]'
            }`}
          >
            {cam.label}
          </button>
        ))}

        <div className="h-5 w-px bg-[#E3E2E8] mx-0.5" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setExploded((v) => (v > 0.1 ? 0 : 0.85))}
          className={`inline-flex h-8 items-center gap-1.5 px-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            exploded > 0.1
              ? 'bg-[#6B1D3A] text-white'
              : 'text-[#5C5763] hover:text-[#17141A] hover:bg-[#F1F1F4]'
          }`}
          title="فتح مقطع الطبقات لرؤية الإسفنجة والحشوة"
        >
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          <span>مقطع الطبقات</span>
        </button>

        <button
          type="button"
          onClick={() => setAutoRotate((r) => !r)}
          title={autoRotate ? 'إيقاف التدوير التلقائي' : 'تدوير تلقائي'}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors shrink-0 cursor-pointer ${
            autoRotate
              ? 'bg-[#17141A] text-white'
              : 'text-[#5C5763] hover:text-[#17141A] hover:bg-[#F1F1F4]'
          }`}
        >
          {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => setShowSaved(true)}
          title="التصاميم المحفوظة"
          className="inline-flex h-8 items-center gap-1 px-2.5 text-xs font-medium text-[#5C5763] rounded-lg transition-colors hover:text-[#17141A] hover:bg-[#F1F1F4] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>المحفوظة</span>
          {savedDesigns.length > 0 && (
            <span className="tabular-nums text-[#6B1D3A]">({savedDesigns.length})</span>
          )}
        </button>

        <button
          type="button"
          onClick={handleReset}
          title="إعادة ضبط التصميم"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#5C5763] transition-colors hover:text-[#17141A] hover:bg-[#F1F1F4] shrink-0 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Unified Collapsible Bottom Control Dock (Zero Side-Panel Occlusion) */}
      <div
        className={`absolute bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-20 w-[min(980px,95vw)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          dockCollapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
        }`}
      >
        {/* Collapse / Expand Handle */}
        <div className="flex justify-center mb-1.5">
          <button
            type="button"
            onClick={() => setDockCollapsed((c) => !c)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/95 border border-[#E3E2E8] px-3.5 text-xs font-medium text-[#17141A] shadow-xs hover:bg-[#F8F8F9] cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>إظهار أدوات التصميم</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>إخفاء الأدوات</span>
              </>
            )}
          </button>
        </div>

        {/* Main Dock Panel — solid surface, hairline border, no backdrop-blur */}
        <div className="rounded-xl bg-white/96 border border-[#E3E2E8] shadow-sm overflow-hidden">
          {/* Tabs Bar */}
          <div className="flex items-center justify-between gap-3 border-b border-[#E3E2E8] px-3 sm:px-4 pt-2">
            <div role="tablist" className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {STUDIO_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2.5 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === tab.id
                      ? 'border-[#6B1D3A] text-[#6B1D3A]'
                      : 'border-transparent text-[#5C5763] hover:text-[#17141A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Compact mobile quick explode & saved toggle */}
            <div className="flex md:hidden items-center gap-1 pb-2 shrink-0">
              <button
                type="button"
                onClick={() => setExploded((v) => (v > 0.1 ? 0 : 0.85))}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md cursor-pointer ${
                  exploded > 0.1 ? 'bg-[#6B1D3A] text-white' : 'text-[#5C5763] bg-[#F1F1F4]'
                }`}
                aria-label="مقطع الطبقات"
              >
                <Layers className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowSaved(true)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#5C5763] bg-[#F1F1F4] cursor-pointer"
                aria-label="التصاميم المحفوظة"
              >
                <Bookmark className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Active Tab Content */}
          <div className="p-4 max-h-[210px] sm:max-h-[195px] overflow-y-auto">
            {activeTab === 'shape' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Shape */}
                <div>
                  <p className="text-xs font-medium text-[#5C5763] mb-2">شكل الكعكة</p>
                  <div className="grid grid-cols-4 md:grid-cols-2 gap-1.5">
                    {SHAPE_OPTIONS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => update('shape', s.id)}
                        className={`h-10 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          config.shape === s.id
                            ? 'border-[#6B1D3A] bg-[#6B1D3A] text-white'
                            : 'border-[#E3E2E8] bg-[#F8F8F9] text-[#17141A] hover:border-[#B9B6C2]'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tiers */}
                <div>
                  <p className="text-xs font-medium text-[#5C5763] mb-2">عدد الطبقات</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {([1, 2, 3] as const).map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => update('tiers', tier)}
                        className={`h-10 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          config.tiers === tier
                            ? 'border-[#6B1D3A] bg-[#6B1D3A] text-white'
                            : 'border-[#E3E2E8] bg-[#F8F8F9] text-[#17141A] hover:border-[#B9B6C2]'
                        }`}
                      >
                        {tier === 1 ? 'طبقة ١' : tier === 2 ? 'طبقتان' : '٣ طبقات'}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center gap-2.5">
                    <label htmlFor="explode-range" className="text-xs text-[#5C5763] whitespace-nowrap">
                      فصل الطبقات
                    </label>
                    <input
                      id="explode-range"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={exploded}
                      onChange={(e) => setExploded(parseFloat(e.target.value))}
                      className="studio-range flex-1"
                    />
                  </div>
                </div>

                {/* Size */}
                <div>
                  <p className="text-xs font-medium text-[#5C5763] mb-2">الحجم (القطر)</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SIZE_OPTIONS.map((sz) => (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() => update('size', sz.id)}
                        className={`h-10 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          config.size === sz.id
                            ? 'border-[#6B1D3A] bg-[#6B1D3A] text-white'
                            : 'border-[#E3E2E8] bg-[#F8F8F9] text-[#17141A] hover:border-[#B9B6C2]'
                        }`}
                      >
                        {sz.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'flavor' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7">
                  <p className="text-xs font-medium text-[#5C5763] mb-2">
                    نوع الكعكة (الإسفنجة) — افتح «مقطع الطبقات» لرؤيتها بالداخل
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {SPONGE_OPTIONS.map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => update('sponge', sp.id)}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-right transition-colors cursor-pointer ${
                          config.sponge === sp.id
                            ? 'border-[#6B1D3A] bg-[#6B1D3A]/8 text-[#17141A]'
                            : 'border-[#E3E2E8] bg-[#F8F8F9] text-[#17141A] hover:border-[#B9B6C2]'
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: sp.color }}
                        />
                        <span className="text-xs font-medium truncate">{sp.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <p className="text-xs font-medium text-[#5C5763] mb-2">الحشوة الداخلية</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {FILLING_OPTIONS.map((fl) => (
                      <button
                        key={fl.id}
                        type="button"
                        onClick={() => update('filling', fl.id)}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-right transition-colors cursor-pointer ${
                          config.filling === fl.id
                            ? 'border-[#6B1D3A] bg-[#6B1D3A]/8 text-[#17141A]'
                            : 'border-[#E3E2E8] bg-[#F8F8F9] text-[#17141A] hover:border-[#B9B6C2]'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: fl.color }}
                        />
                        <span className="text-xs font-medium truncate">{fl.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'colors' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Frosting finish */}
                <div className="lg:col-span-4">
                  <p className="text-xs font-medium text-[#5C5763] mb-2">ملمس التغطية</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {FROSTING_OPTIONS.map((fr) => (
                      <button
                        key={fr.id}
                        type="button"
                        onClick={() => update('frostingFinish', fr.id)}
                        className={`h-9 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          config.frostingFinish === fr.id
                            ? 'border-[#6B1D3A] bg-[#6B1D3A] text-white'
                            : 'border-[#E3E2E8] bg-[#F8F8F9] text-[#17141A] hover:border-[#B9B6C2]'
                        }`}
                      >
                        {fr.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Base & Accent Colors */}
                <div className="lg:col-span-5 space-y-3">
                  <div>
                    <p className="text-xs font-medium text-[#5C5763] mb-1.5">لون الكعكة الأساسي</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {BASE_COLOR_SWATCHES.map((sw) => {
                        const selected = config.baseColor.toLowerCase() === sw.hex.toLowerCase();
                        return (
                          <button
                            key={sw.hex}
                            type="button"
                            title={sw.name}
                            aria-label={sw.name}
                            onClick={() => update('baseColor', sw.hex)}
                            className={`h-7 w-7 rounded-full border transition-transform cursor-pointer ${
                              selected
                                ? 'scale-110 ring-2 ring-[#6B1D3A] ring-offset-2 border-black/20'
                                : 'border-black/20 hover:scale-105'
                            }`}
                            style={{ backgroundColor: sw.hex }}
                          />
                        );
                      })}
                      <label
                        title="اختيار لون مخصص"
                        className="relative h-7 w-7 rounded-full border border-dashed border-[#8B8694] overflow-hidden cursor-pointer flex items-center justify-center"
                      >
                        <input
                          type="color"
                          value={config.baseColor}
                          onChange={(e) => update('baseColor', e.target.value)}
                          className="swatch-picker h-7 w-7"
                          aria-label="لون مخصص للكعكة"
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[#5C5763] mb-1.5">لون التفاصيل والكريمة</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {ACCENT_COLOR_SWATCHES.map((sw) => {
                        const selected = config.accentColor.toLowerCase() === sw.hex.toLowerCase();
                        return (
                          <button
                            key={sw.hex}
                            type="button"
                            title={sw.name}
                            aria-label={sw.name}
                            onClick={() => update('accentColor', sw.hex)}
                            className={`h-6 w-6 rounded-full border transition-transform cursor-pointer ${
                              selected
                                ? 'scale-110 ring-2 ring-[#6B1D3A] ring-offset-2 border-black/20'
                                : 'border-black/20 hover:scale-105'
                            }`}
                            style={{ backgroundColor: sw.hex }}
                          />
                        );
                      })}
                      <label
                        title="اختيار لون مخصص للتفاصيل"
                        className="relative h-6 w-6 rounded-full border border-dashed border-[#8B8694] overflow-hidden cursor-pointer"
                      >
                        <input
                          type="color"
                          value={config.accentColor}
                          onChange={(e) => update('accentColor', e.target.value)}
                          className="swatch-picker h-6 w-6"
                          aria-label="لون مخصص للتفاصيل"
                        />
                      </label>
                    </div>
                  </div>
                </div>

                {/* Drip Sauce */}
                <div className="lg:col-span-3">
                  <p className="text-xs font-medium text-[#5C5763] mb-2">الصوص المنسكب</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DRIP_OPTIONS.map((dr) => (
                      <button
                        key={dr.id}
                        type="button"
                        onClick={() => update('drip', dr.id)}
                        className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          config.drip === dr.id
                            ? 'border-[#6B1D3A] bg-[#6B1D3A]/8 text-[#17141A]'
                            : 'border-[#E3E2E8] bg-[#F8F8F9] text-[#17141A] hover:border-[#B9B6C2]'
                        }`}
                      >
                        {dr.id !== 'none' && (
                          <span
                            className="h-3 w-3 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: dr.color }}
                          />
                        )}
                        <span className="truncate">{dr.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'decor' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Piping border */}
                <div className="lg:col-span-3">
                  <p className="text-xs font-medium text-[#5C5763] mb-2">حواف الكريمة</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PIPING_OPTIONS.map((pp) => (
                      <button
                        key={pp.id}
                        type="button"
                        onClick={() => update('piping', pp.id)}
                        className={`h-9 rounded-lg border px-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          config.piping === pp.id
                            ? 'border-[#6B1D3A] bg-[#6B1D3A] text-white'
                            : 'border-[#E3E2E8] bg-[#F8F8F9] text-[#17141A] hover:border-[#B9B6C2]'
                        }`}
                      >
                        {pp.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Toppers (multi-select) */}
                <div className="lg:col-span-6">
                  <p className="text-xs font-medium text-[#5C5763] mb-2">
                    التزيين والإضافات (يمكن اختيار أكثر من عنصر)
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {TOPPING_OPTIONS.map((tp) => {
                      const active = config.toppings.includes(tp.id);
                      return (
                        <button
                          key={tp.id}
                          type="button"
                          onClick={() => toggleTopping(tp.id)}
                          className={`flex items-center justify-between gap-1.5 h-9 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-[#6B1D3A] bg-[#6B1D3A]/8 text-[#6B1D3A]'
                              : 'border-[#E3E2E8] bg-[#F8F8F9] text-[#17141A] hover:border-[#B9B6C2]'
                          }`}
                        >
                          <span className="truncate">{tp.label}</span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Stand material */}
                <div className="lg:col-span-3">
                  <p className="text-xs font-medium text-[#5C5763] mb-2">قاعدة العرض</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {STAND_OPTIONS.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => update('stand', st.id)}
                        className={`flex items-center gap-1.5 h-9 rounded-lg border px-2 text-xs font-medium transition-colors cursor-pointer ${
                          config.stand === st.id
                            ? 'border-[#6B1D3A] bg-[#6B1D3A]/8 text-[#17141A]'
                            : 'border-[#E3E2E8] bg-[#F8F8F9] text-[#17141A] hover:border-[#B9B6C2]'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/20 shrink-0"
                          style={{ backgroundColor: st.swatch }}
                        />
                        <span className="truncate">{st.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'text' && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
                <div className="md:col-span-5">
                  <label htmlFor="cake-inscription" className="block text-xs font-medium text-[#5C5763] mb-1.5">
                    العبارة على لوحة الكعكة (حتى ٢٨ حرفاً)
                  </label>
                  <input
                    id="cake-inscription"
                    type="text"
                    maxLength={28}
                    value={config.inscription}
                    onChange={(e) => {
                      const val = e.target.value;
                      onChange({
                        ...config,
                        inscription: val,
                        plaqueStyle:
                          val.trim().length > 0 && config.plaqueStyle === 'none'
                            ? 'dark_choco'
                            : config.plaqueStyle,
                      });
                    }}
                    placeholder="مثال: عيد ميلاد سعيد يا سارة"
                    className="h-10 w-full rounded-lg border border-[#D8D6DF] bg-[#F8F8F9] px-3 text-sm text-[#17141A] placeholder:text-[#8B8694]"
                  />
                </div>

                <div className="md:col-span-7">
                  <p className="text-xs font-medium text-[#5C5763] mb-1.5">نمط اللوحة</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {PLAQUE_OPTIONS.map((pl) => (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => update('plaqueStyle', pl.id)}
                        className={`flex items-center justify-center gap-1.5 h-10 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          config.plaqueStyle === pl.id
                            ? 'border-[#6B1D3A] bg-[#6B1D3A] text-white'
                            : 'border-[#E3E2E8] bg-[#F8F8F9] text-[#17141A] hover:border-[#B9B6C2]'
                        }`}
                      >
                        {pl.id !== 'none' && (
                          <span
                            className="h-3 w-3 rounded-full border border-black/20 shrink-0"
                            style={{ backgroundColor: pl.bg }}
                          />
                        )}
                        <span>{pl.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Saved Designs Slide-Over Modal */}
      {showSaved && (
        <div className="fixed inset-0 z-50 flex justify-start bg-black/35">
          <div className="w-full max-w-sm bg-white h-full border-l border-[#E3E2E8] flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E3E2E8]">
              <h2 className="font-sans text-base font-semibold text-[#17141A]">
                التصاميم المحفوظة ({savedDesigns.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowSaved(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5C5763] hover:bg-[#F1F1F4] cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {savedDesigns.length === 0 ? (
                <p className="text-sm text-[#5C5763] text-center py-12">
                  لا توجد تصاميم محفوظة بعد. اضغط على أيقونة الحفظ للرجوع إلى تصميمك لاحقاً.
                </p>
              ) : (
                savedDesigns.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center gap-3 rounded-xl border border-[#E3E2E8] bg-[#F8F8F9] p-3"
                  >
                    <SafeImage
                      src={d.thumbnail}
                      alt={d.name}
                      className="h-16 w-16 rounded-lg object-cover bg-[#ECECF0] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#17141A] truncate">{d.name}</p>
                      <p className="text-xs text-[#5C5763] mt-0.5 tabular-nums">
                        {formatPrice(d.price)}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onChange({ ...d.config });
                            setShowSaved(false);
                          }}
                          className="text-xs font-medium text-[#6B1D3A] hover:underline cursor-pointer"
                        >
                          تحميل
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSaved(d.id)}
                          className="inline-flex items-center gap-1 text-xs text-[#5C5763] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>حذف</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          <button
            type="button"
            className="flex-1 cursor-default"
            aria-label="إغلاق النافذة"
            onClick={() => setShowSaved(false)}
          />
        </div>
      )}
    </main>
  );
}
