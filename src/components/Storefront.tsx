import { useMemo, useState } from 'react';
import { ArrowLeft, Move3d, Plus, SlidersHorizontal } from 'lucide-react';
import {
  CATEGORY_FILTERS,
  HERO_SHOWCASE_CONFIGS,
  READY_CAKES,
  formatPrice,
} from '../data/catalog';
import type { CakeCategory, CakeConfig, ReadyCake } from '../types/cake';
import { CakeCanvas3D } from './CakeCanvas3D';
import { SafeImage } from './SafeImage';

interface StorefrontProps {
  onOpenStudio: (initialConfig?: CakeConfig) => void;
  onAddReadyCake: (cake: ReadyCake) => void;
}

export function Storefront({ onOpenStudio, onAddReadyCake }: StorefrontProps) {
  const [category, setCategory] = useState<CakeCategory>('all');
  const [heroIdx, setHeroIdx] = useState(0);

  const filteredCakes = useMemo(() => {
    if (category === 'all') return READY_CAKES;
    return READY_CAKES.filter((c) => c.category === category);
  }, [category]);

  const activeHero = HERO_SHOWCASE_CONFIGS[heroIdx];

  const scrollToCatalog = () => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main>
      {/* Section 1: Asymmetric Split Hero with Live Interactive 3D Cake */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 pt-6 pb-16 lg:pt-10 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Editorial Copy Column */}
          <div className="lg:col-span-5 flex flex-col justify-center py-4 lg:py-10">
            <p className="text-sm text-[#5C5763] mb-4">
              مخبز حرفي · توصيل مبرد في نفس اليوم
            </p>
            <h1 className="font-display text-[clamp(2.4rem,4.2vw,3.9rem)] leading-[1.18] font-bold text-[#17141A] [text-wrap:balance]">
              صمّم كعكتك بثلاثة أبعاد، ونخبزها لك بإتقان
            </h1>
            <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-[#5C5763]">
              اختر الشكل وعدد الطبقات ونوع الإسفنجة والحشوة ودرجات الألوان والتزيين، وشاهد كل تفصيلة من جميع الزوايا قبل إرسال طلبك مباشرة إلى مطبخنا.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onOpenStudio(activeHero.config)}
                className="inline-flex h-12 items-center gap-2.5 rounded-lg bg-[#6B1D3A] px-6 text-sm font-medium text-white transition-colors hover:bg-[#53152C] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>ابدأ التصميم ثلاثي الأبعاد</span>
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={scrollToCatalog}
                className="inline-flex h-12 items-center rounded-lg border border-[#D8D6DF] bg-white px-5 text-sm font-medium text-[#17141A] transition-colors hover:border-[#17141A] whitespace-nowrap shrink-0 cursor-pointer"
              >
                تصفح الكعك الجاهز
              </button>
            </div>

            <div className="mt-10 pt-6 border-t border-[#E3E2E8] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#5C5763]">
              <span>٤ أشكال قابلة للتخصيص</span>
              <span aria-hidden="true">·</span>
              <span>٦ نكهات طبيعية</span>
              <span aria-hidden="true">·</span>
              <span>حتى ٣ طبقات فاخرة</span>
            </div>
          </div>

          {/* Live 3D Interactive Showcase Column */}
          <div className="lg:col-span-7 relative min-h-[380px] sm:min-h-[460px] lg:min-h-[560px] rounded-xl overflow-hidden border border-[#E3E2E8] bg-[#EFEFF2]">
            <CakeCanvas3D
              config={activeHero.config}
              mode="showcase"
              autoRotate
              className="absolute inset-0"
            />

            {/* Subtle interaction hint (top-start) */}
            <div className="pointer-events-none absolute top-4 right-4 z-10 inline-flex items-center gap-1.5 rounded-lg bg-white/95 border border-[#E3E2E8] px-3 py-1.5 text-xs text-[#5C5763]">
              <Move3d className="h-3.5 w-3.5 text-[#6B1D3A]" aria-hidden="true" />
              <span>اسحب لتدوير النموذج ٣٦٠°</span>
            </div>

            {/* Quick preset switcher at bottom center (solid surface, zero backdrop-blur over WebGL) */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 rounded-lg bg-white/95 border border-[#E3E2E8] p-1">
              {HERO_SHOWCASE_CONFIGS.map((preset, idx) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setHeroIdx(idx)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    heroIdx === idx
                      ? 'bg-[#17141A] text-white'
                      : 'text-[#5C5763] hover:text-[#17141A]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Ready-to-Order Collection */}
      <section
        id="catalog"
        className="border-t border-[#E3E2E8] bg-white py-16 lg:py-24 scroll-mt-16"
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#17141A]">
                مختارات جاهزة للطلب
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#5C5763]">
                اطلبها كما هي، أو افتح أي تصميم في الاستوديو لتعديل لونه ونكهته وكتابته.
              </p>
            </div>

            {/* Segmented Category Filter */}
            <div
              role="tablist"
              aria-label="تصفية الكعك حسب المناسبة"
              className="flex items-center gap-1 overflow-x-auto no-scrollbar rounded-lg bg-[#F1F1F4] p-1 self-start md:self-auto"
            >
              {CATEGORY_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={category === f.id}
                  onClick={() => setCategory(f.id)}
                  className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    category === f.id
                      ? 'bg-white text-[#17141A] shadow-xs'
                      : 'text-[#5C5763] hover:text-[#17141A]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {filteredCakes.map((cake) => (
              <article
                key={cake.id}
                className="group flex flex-col rounded-xl bg-[#F8F8F9] border border-[#E3E2E8] overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#ECECF0]">
                  <SafeImage
                    src={cake.image}
                    alt={cake.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2 text-xs text-[#5C5763]">
                    <span>{cake.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>تكفي {cake.servings}</span>
                  </div>

                  <h3 className="mt-1.5 font-sans text-base font-semibold text-[#17141A]">
                    {cake.name}
                  </h3>
                  <p className="mt-1 text-sm text-[#5C5763] line-clamp-2">{cake.shortNote}</p>

                  <div className="mt-auto pt-5 flex items-center justify-between gap-3">
                    <span className="text-base font-semibold text-[#17141A] tabular-nums whitespace-nowrap">
                      {formatPrice(cake.price)}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenStudio(cake.config)}
                        title="تعديل هذا التصميم في الاستوديو ثلاثي الأبعاد"
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#D8D6DF] bg-white px-3 text-xs font-medium text-[#17141A] transition-colors hover:border-[#17141A] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>عدّل ٣D</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddReadyCake(cake)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#17141A] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#6B1D3A] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>أضف للسلة</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: Craftsmanship & Proof */}
      <section
        id="story"
        className="border-t border-[#E3E2E8] bg-[#F8F8F9] py-16 lg:py-24 scroll-mt-16"
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#17141A]">
              مكونات صادقة ودقة في كل تفصيلة
            </h2>
            <p className="mt-3 text-base text-[#5C5763] leading-relaxed">
              كل كعكة تُخبز عند الطلب باستخدام شوكولاتة بلجيكية نقية وزبدة حيوانية طازجة وفواكه موسمية، وتُطابق التصميم الذي أنشأته بدقة.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 border-t border-[#E3E2E8] pt-10">
            <div>
              <p className="text-xs text-[#6B1D3A] font-medium mb-2">٠١. الخامات</p>
              <h3 className="font-sans text-lg font-semibold text-[#17141A]">
                شوكولاتة ٧٠٪ وفانيليا طبيعية
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5C5763]">
                نعتمد على قرون فانيليا مدغشقر والكاكاو البلجيكي والفستق الحلبي المحمص يومياً دون نكهات صناعية.
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B1D3A] font-medium mb-2">٠٢. التخصيص</p>
              <h3 className="font-sans text-lg font-semibold text-[#17141A]">
                معاينة حقيقية قبل الخبز
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5C5763]">
                يُرسل ملف مواصفات تصميمك ثلاثي الأبعاد مع صورة المعاينة ودرجة اللون الدقيقة مباشرة إلى شيف الحلويات.
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B1D3A] font-medium mb-2">٠٣. التوصيل</p>
              <h3 className="font-sans text-lg font-semibold text-[#17141A]">
                مركبات مبردة وموعد مضبوط
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5C5763]">
                شحن مجاني للطلبات فوق ٢٨٠ ر.س، وتغليف مخصص يحفظ ارتفاع الطبقات وحواف الكريمة حتى باب منزلك.
              </p>
            </div>
          </div>

          <div className="mt-14 pt-10 border-t border-[#E3E2E8] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <blockquote className="max-w-3xl text-lg font-display leading-relaxed text-[#17141A]">
              «صممتُ كعكة تخرج أختي بطبقتين ولون فستقي هادئ مع ماكارون وردي، ووصلت مطابقة تماماً للنموذج ثلاثي الأبعاد وبمذاق رائع بشهادة جميع الضيوف.»
            </blockquote>
            <div className="text-sm text-[#5C5763] shrink-0">
              <p className="font-semibold text-[#17141A]">سارة العتيبي</p>
              <p>الرياض · طلب مخصص (طبقتان)</p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E3E2E8] bg-white py-10">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#5C5763]">
          <div className="flex items-center gap-3">
            <span className="font-display text-lg font-bold text-[#17141A]">دار غاناش</span>
            <span aria-hidden="true">·</span>
            <span>جميع الحقوق محفوظة © {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onOpenStudio()}
              className="hover:text-[#17141A] transition-colors cursor-pointer"
            >
              استوديو التصميم ٣D
            </button>
            <button
              type="button"
              onClick={scrollToCatalog}
              className="hover:text-[#17141A] transition-colors cursor-pointer"
            >
              المتجر
            </button>
            <span>يومياً ٩ ص – ١١ م</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
