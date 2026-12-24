import { useState, type FormEvent } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import {
  FREE_DELIVERY_THRESHOLD,
  STANDARD_DELIVERY_FEE,
  formatPrice,
} from '../data/catalog';
import type { CartItem, OrderRecord } from '../types/cake';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  lastOrder: OrderRecord | null;
  onClose: () => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onPlaceOrder: (order: Omit<OrderRecord, 'orderNumber' | 'createdAt' | 'items' | 'subtotal' | 'deliveryFee' | 'total'>) => void;
  onResetOrder: () => void;
}

type DrawerStep = 'cart' | 'checkout' | 'confirmed';

export function CartDrawer({
  open,
  items,
  lastOrder,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
  onResetOrder,
}: CartDrawerProps) {
  const [step, setStep] = useState<DrawerStep>('cart');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('الرياض');
  const [address, setAddress] = useState('');
  const [deliveryDate, setDeliveryDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'card'>('cod');
  const [giftNote, setGiftNote] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const deliveryFee = items.length === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const total = subtotal + deliveryFee;
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('cart');
      onResetOrder();
    } else if (items.length === 0) {
      setStep('cart');
    }
    setError('');
    onClose();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim() || !address.trim()) {
      setError('يرجى تعبئة الاسم الكامل ورقم الجوال وعنوان التوصيل.');
      return;
    }
    setError('');
    onPlaceOrder({
      customerName: customerName.trim(),
      phone: phone.trim(),
      city: city.trim(),
      address: address.trim(),
      deliveryDate,
      paymentMethod,
      giftNote: giftNote.trim(),
    });
    setStep('confirmed');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" role="dialog" aria-modal="true" aria-label="سلة التسوق">
      {/* Backdrop click target */}
      <button
        type="button"
        onClick={handleClose}
        className="flex-1 cursor-default"
        aria-label="إغلاق السلة"
      />

      {/* Drawer panel (in RTL, justify-end places it cleanly on the left side under the Cart button) */}
      <aside className="flex h-full w-full max-w-md flex-col bg-white border-r border-[#E3E2E8]">
        <div className="flex items-center justify-between border-b border-[#E3E2E8] px-5 py-4">
          <h2 className="font-sans text-base font-semibold text-[#17141A]">
            {step === 'cart'
              ? `سلة التسوق (${items.reduce((s, i) => s + i.quantity, 0)})`
              : step === 'checkout'
                ? 'إتمام الطلب'
                : 'تم تأكيد طلبك'}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#5C5763] hover:bg-[#F1F1F4] cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step 1: Cart Items */}
        {step === 'cart' && (
          <>
            {items.length > 0 && (
              <div className="border-b border-[#E3E2E8] bg-[#F8F8F9] px-5 py-2.5 text-xs text-[#5C5763]">
                {remainingForFree === 0 ? (
                  <span className="font-medium text-[#17141A]">
                    مؤهل للتوصيل المبرد المجاني
                  </span>
                ) : (
                  <span>
                    أضف <strong className="tabular-nums text-[#17141A]">{formatPrice(remainingForFree)}</strong> للحصول على توصيل مجاني
                  </span>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <ShoppingBag className="h-10 w-10 text-[#B9B6C2]" strokeWidth={1.4} />
                  <p className="mt-3 text-sm font-medium text-[#17141A]">سلتك فارغة حالياً</p>
                  <p className="mt-1 text-xs text-[#5C5763]">
                    اختر كعكة جاهزة أو صمّم كعكتك الخاصة في الاستوديو ثلاثي الأبعاد.
                  </p>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-3.5 pb-4 border-b border-[#E3E2E8] last:border-b-0"
                  >
                    <SafeImage
                      src={item.thumbnail}
                      alt={item.name}
                      className="h-20 w-20 rounded-lg object-cover bg-[#ECECF0] border border-[#E3E2E8] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-sans text-sm font-semibold text-[#17141A] leading-snug">
                          {item.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          className="text-[#8B8694] hover:text-red-700 p-0.5 cursor-pointer"
                          aria-label={`حذف ${item.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs text-[#5C5763] line-clamp-2">{item.subtitle}</p>
                      {item.isCustom && item.config?.inscription.trim() && (
                        <p className="mt-1 text-xs text-[#6B1D3A]">
                          الكتابة: «{item.config.inscription.trim()}»
                        </p>
                      )}

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-[#E3E2E8] bg-[#F8F8F9]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.id, -1)}
                            className="inline-flex h-8 w-8 items-center justify-center text-[#17141A] hover:bg-[#ECECF0] rounded-r-lg cursor-pointer"
                            aria-label="تقليل الكمية"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-8 text-center text-xs font-medium tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.id, 1)}
                            className="inline-flex h-8 w-8 items-center justify-center text-[#17141A] hover:bg-[#ECECF0] rounded-l-lg cursor-pointer"
                            aria-label="زيادة الكمية"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <span className="text-sm font-semibold text-[#17141A] tabular-nums">
                          {formatPrice(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-[#E3E2E8] p-5 space-y-3 bg-white">
                <div className="flex justify-between text-sm text-[#5C5763]">
                  <span>المجموع الفرعي</span>
                  <span className="tabular-nums text-[#17141A]">{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm text-[#5C5763]">
                  <span>التوصيل المبرد</span>
                  <span className="tabular-nums text-[#17141A]">
                    {deliveryFee === 0 ? 'مجاني' : formatPrice(deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#E3E2E8] text-base font-semibold text-[#17141A]">
                  <span>الإجمالي</span>
                  <span className="tabular-nums">{formatPrice(total)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="mt-2 h-11 w-full rounded-lg bg-[#6B1D3A] text-sm font-medium text-white transition-colors hover:bg-[#53152C] cursor-pointer"
                >
                  متابعة لإتمام الطلب
                </button>
              </div>
            )}
          </>
        )}

        {/* Step 2: Checkout Form */}
        {step === 'checkout' && (
          <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {error && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {error}
                </p>
              )}

              <div>
                <label htmlFor="co-name" className="block text-xs font-medium text-[#5C5763] mb-1">
                  الاسم الكامل
                </label>
                <input
                  id="co-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#D8D6DF] bg-[#F8F8F9] px-3 text-sm"
                  placeholder="الاسم الثلاثي"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="co-phone" className="block text-xs font-medium text-[#5C5763] mb-1">
                    رقم الجوال
                  </label>
                  <input
                    id="co-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#D8D6DF] bg-[#F8F8F9] px-3 text-sm tabular-nums"
                    placeholder="05XXXXXXXX"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label htmlFor="co-city" className="block text-xs font-medium text-[#5C5763] mb-1">
                    المدينة
                  </label>
                  <select
                    id="co-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="h-10 w-full rounded-lg border border-[#D8D6DF] bg-[#F8F8F9] px-3 text-sm"
                  >
                    <option value="الرياض">الرياض</option>
                    <option value="جدة">جدة</option>
                    <option value="الدمام">الدمام</option>
                    <option value="الخبر">الخبر</option>
                    <option value="مكة المكرمة">مكة المكرمة</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="co-address" className="block text-xs font-medium text-[#5C5763] mb-1">
                  العنوان التفصيلي
                </label>
                <input
                  id="co-address"
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#D8D6DF] bg-[#F8F8F9] px-3 text-sm"
                  placeholder="الحي، الشارع، رقم المبنى"
                />
              </div>

              <div>
                <label htmlFor="co-date" className="block text-xs font-medium text-[#5C5763] mb-1">
                  تاريخ التوصيل المفضل
                </label>
                <input
                  id="co-date"
                  type="date"
                  required
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#D8D6DF] bg-[#F8F8F9] px-3 text-sm tabular-nums"
                />
              </div>

              <div>
                <p className="text-xs font-medium text-[#5C5763] mb-1.5">طريقة الدفع</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`h-10 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      paymentMethod === 'cod'
                        ? 'border-[#6B1D3A] bg-[#6B1D3A] text-white'
                        : 'border-[#E3E2E8] bg-[#F8F8F9] text-[#17141A]'
                    }`}
                  >
                    الدفع عند الاستلام
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`h-10 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      paymentMethod === 'card'
                        ? 'border-[#6B1D3A] bg-[#6B1D3A] text-white'
                        : 'border-[#E3E2E8] bg-[#F8F8F9] text-[#17141A]'
                    }`}
                  >
                    بطاقة مدى / ائتمان
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="co-note" className="block text-xs font-medium text-[#5C5763] mb-1">
                  ملاحظة أو بطاقة إهداء (اختياري)
                </label>
                <textarea
                  id="co-note"
                  rows={2}
                  value={giftNote}
                  onChange={(e) => setGiftNote(e.target.value)}
                  className="w-full rounded-lg border border-[#D8D6DF] bg-[#F8F8F9] p-3 text-sm resize-none"
                  placeholder="أكتب رسالة تُرفق مع الطلب..."
                />
              </div>
            </div>

            <div className="border-t border-[#E3E2E8] p-5 space-y-2.5 bg-white">
              <div className="flex justify-between text-base font-semibold text-[#17141A]">
                <span>الإجمالي المستحق</span>
                <span className="tabular-nums">{formatPrice(total)}</span>
              </div>
              <button
                type="submit"
                className="h-11 w-full rounded-lg bg-[#6B1D3A] text-sm font-medium text-white transition-colors hover:bg-[#53152C] cursor-pointer"
              >
                تأكيد الطلب
              </button>
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="h-9 w-full text-xs font-medium text-[#5C5763] hover:text-[#17141A] cursor-pointer"
              >
                العودة إلى السلة
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Confirmation Receipt */}
        {step === 'confirmed' && lastOrder && (
          <div className="flex-1 overflow-y-auto px-6 py-8 flex flex-col items-center text-center">
            <CheckCircle2 className="h-12 w-12 text-[#2E6B46]" strokeWidth={1.6} />
            <h3 className="mt-4 font-display text-2xl font-bold text-[#17141A]">
              شكراً لطلبك يا {lastOrder.customerName}
            </h3>
            <p className="mt-1.5 text-sm text-[#5C5763]">
              رقم الطلب <span className="font-semibold text-[#17141A] tabular-nums" dir="ltr">{lastOrder.orderNumber}</span> · قيد التحضير
            </p>

            <div className="mt-6 w-full rounded-xl border border-[#E3E2E8] bg-[#F8F8F9] p-4 text-right text-xs space-y-2 text-[#5C5763]">
              <div className="flex justify-between">
                <span>تاريخ التوصيل</span>
                <span className="font-medium text-[#17141A] tabular-nums">{lastOrder.deliveryDate}</span>
              </div>
              <div className="flex justify-between">
                <span>العنوان</span>
                <span className="font-medium text-[#17141A]">{lastOrder.city} — {lastOrder.address}</span>
              </div>
              <div className="flex justify-between">
                <span>طريقة الدفع</span>
                <span className="font-medium text-[#17141A]">
                  {lastOrder.paymentMethod === 'cod' ? 'الدفع عند الاستلام' : 'بطاقة مدى / ائتمان'}
                </span>
              </div>
              <div className="pt-2 border-t border-[#E3E2E8] flex justify-between text-sm font-semibold text-[#17141A]">
                <span>الإجمالي</span>
                <span className="tabular-nums">{formatPrice(lastOrder.total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="mt-8 h-11 w-full rounded-lg bg-[#17141A] text-sm font-medium text-white hover:bg-[#6B1D3A] transition-colors cursor-pointer"
            >
              متابعة التصفح
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
