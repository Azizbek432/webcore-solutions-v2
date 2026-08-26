'use client';

import { useState, FormEvent } from 'react';
import { ServiceItem } from '@/data/services';
import { useLanguage } from '@/context/LanguageContext';
import { X, Send, CheckCircle2, AlertCircle } from 'lucide-react';

interface Props {
  service: ServiceItem | null;
  onClose: () => void;
}

export default function CheckoutModal({ service, onClose }: Props) {
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  if (!service) return null;

  const getTranslation = (key: string): string => {
    if (key in t) {
      return t[key as keyof typeof t] as unknown as string;
    }
    return key;
  };

  const serviceTitle = getTranslation(service.titleKey);

  const validateContact = (val: string): boolean => {
    if (val.startsWith('@') && val.length >= 4) {
      return true;
    }
    const phoneRegex = /^(\+?998|998)?[\s-]?([0-9]{2})[\s-]?([0-9]{3})[\s-]?([0-9]{2})[\s-]?([0-9]{2})$/;
    const cleanPhone = val.replace(/[\s()-]/g, '');
    
    return phoneRegex.test(cleanPhone) || /^\+[1-9]\d{8,14}$/.test(cleanPhone);
  };

  const handlePhoneChange = (val: string) => {
    setPhone(val);
    if (phoneError) setPhoneError('');
  };

  const handleOrder = async (e: FormEvent) => {
    e.preventDefault();

    if (!validateContact(phone)) {
      setPhoneError('Iltimos, haqiqiy telefon raqami (+998 90 123 45 67) yoki @username kiriting!');
      return;
    }

    setIsSubmitting(true);

    const BOT_TOKEN = process.env.NEXT_PUBLIC_TELEGRAM_BOT_TOKEN || '8999870201:AAFwAHi2Jpd16BBhI6DTD9aooiYQNrJbSEQ';
    const CHAT_ID = process.env.NEXT_PUBLIC_TELEGRAM_CHAT_ID || '7974635142';

    const cleanPhone = phone.replace(/[^0-9+]/g, '');
    const directCallLink = cleanPhone.startsWith('+') ? `tel:${cleanPhone}` : `tel:+${cleanPhone}`;
    const tgLink = phone.startsWith('@') ? `https://t.me/${phone.replace('@', '')}` : `https://t.me/+${cleanPhone.replace('+', '')}`;

    const now = new Date().toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent' });

    const text = 
      `⚡ **YANGI BUYURTMA QABUL QILINDI!** ⚡\n\n` +
      `📌 **XIZMAT TAFSILOTLARI:**\n` +
      `▫️ **Nomi:** ${serviceTitle}\n` +
      `▫️ **Kategoriya:** ${service.category.toUpperCase()}\n` +
      `▫️ **Boshlang'ich narx:** \`${service.price}\` \n` +
      `▫️ **Service ID:** \`${service.id}\` \n\n` +
      `👤 **MIJOZ MA'LUMOTLARI:**\n` +
      `▫️ **Ismi:** ${name}\n` +
      `▫️ **Aloqa:** \`${phone}\` \n` +
      `▫️ **Tezkor Telegram:** [Xabar yuborish](${tgLink})\n` +
      `▫️ **Tezkor Qo'ng'iroq:** [Qo'ng'iroq qilish](${directCallLink})\n\n` +
      `🕒 **Vaqt:** ${now}\n` +
      `🌐 **Manbaa:** WebCore Solutions Platform`;

    try {
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          chat_id: CHAT_ID, 
          text, 
          parse_mode: 'Markdown',
          disable_web_page_preview: true
        }),
      });
      setSent(true);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
      <div className="relative w-full max-w-md bg-white dark:bg-cyber-card border border-slate-200 dark:border-amber-500/30 rounded-2xl p-6 shadow-2xl text-slate-900 dark:text-white transition-all">
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-amber-500">
          <X className="w-5 h-5" />
        </button>

        {sent ? (
          <div className="py-8 text-center space-y-4">
            <CheckCircle2 className="w-16 h-16 text-amber-500 mx-auto animate-bounce" />
            <h3 className="text-xl font-bold">
              {getTranslation('orderAccepted') !== 'orderAccepted' ? getTranslation('orderAccepted') : 'Buyurtma Qabul Qilindi!'}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {getTranslation('orderContactSoon') !== 'orderContactSoon' ? getTranslation('orderContactSoon') : 'Tez orada siz bilan aloqaga chiqamiz.'}
            </p>
            <button onClick={onClose} className="w-full py-2.5 bg-amber-500 text-black font-semibold rounded-xl hover:bg-amber-600 transition">
              {getTranslation('close') !== 'close' ? getTranslation('close') : 'Yopish'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleOrder} className="space-y-4">
            <div>
              <span className="text-xs uppercase tracking-widest text-amber-500 font-bold">
                {getTranslation('placeOrder') !== 'placeOrder' ? getTranslation('placeOrder') : 'Buyurtma berish'}
              </span>
              <h3 className="text-xl font-bold">{serviceTitle}</h3>
              <p className="text-amber-500 text-lg font-extrabold mt-1">{service.price}</p>
            </div>

            <div className="space-y-3">
              <div>
                <input
                  type="text"
                  placeholder={getTranslation('namePlaceholder') !== 'namePlaceholder' ? getTranslation('namePlaceholder') : 'Ismingiz'}
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-3 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <input
                  type="text"
                  placeholder="+998 90 123 45 67 yoki @username"
                  required
                  value={phone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  className={`w-full p-3 bg-slate-100 dark:bg-slate-900 border ${
                    phoneError ? 'border-red-500' : 'border-slate-300 dark:border-slate-800'
                  } rounded-xl focus:outline-none focus:border-amber-500`}
                />
                {phoneError && (
                  <div className="flex items-center gap-1 text-red-500 text-xs mt-1.5 px-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{phoneError}</span>
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-black font-bold rounded-xl flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-amber-500/20 disabled:opacity-50"
            >
              {isSubmitting ? (
                getTranslation('sending') !== 'sending' ? getTranslation('sending') : 'Yuborilmoqda...'
              ) : (
                <><Send className="w-4 h-4" /> {getTranslation('instantCheckout') !== 'instantCheckout' ? getTranslation('instantCheckout') : 'Instant Checkout'}</>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}