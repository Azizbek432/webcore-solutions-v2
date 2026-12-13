'use client';

import { useState, FormEvent } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useLanguage } from '@/context/LanguageContext';
import { Calculator as CalcIcon, Send, CheckCircle, AlertTriangle } from 'lucide-react';

export type ServiceType = 'landing' | 'corporate' | 'ecommerce' | 'mobile' | 'telegram_bot';

export interface CalculatorTranslations {
  calcTitle: string;
  successTitle: string;
  successDesc: string;
  recalculateBtn: string;
  serviceTypeLabel: string;
  landingOption: string;
  corporateOption: string;
  ecommerceOption: string;
  mobileOption?: string;
  botOption?: string;
  pagesLabel?: string;
  screensLabel?: string;
  modulesLabel?: string;
  telegramBotOption: string;
  estimatedPriceLabel: string;
  namePlaceholder: string;
  submittingBtn: string;
  submitBtn: string;
}

interface PricingConfig {
  base: number;
  extraRate: number;
  defaultLabel: string;
}

const PRICING_MAP: Record<ServiceType, PricingConfig> = {
  landing: { base: 50, extraRate: 10, defaultLabel: 'Landing Page ($50 dan)' },
  telegram_bot: { base: 60, extraRate: 10, defaultLabel: 'Telegram Bot ($60 dan)' },
  corporate: { base: 140, extraRate: 15, defaultLabel: 'Korporativ Sayt ($140 dan)' },
  ecommerce: { base: 220, extraRate: 20, defaultLabel: "E-Commerce / Do'kon ($220 dan)" },
  mobile: { base: 300, extraRate: 20, defaultLabel: 'Mobil Ilova iOS/Android ($300 dan)' },
};

const EXTRA_BOT_PRICE = 40;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default function Calculator() {
  const { language, t } = useLanguage();
  const translations = t as unknown as CalculatorTranslations;

  const [serviceType, setServiceType] = useState<ServiceType>('landing');
  const [pages, setPages] = useState<number>(1);
  const [needBot, setNeedBot] = useState<boolean>(false);
  const [fullName, setFullName] = useState<string>('');
  const [contactInfo, setContactInfo] = useState<string>('');
  const [contactError, setContactError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const calculatePrice = (): number => {
    const config = PRICING_MAP[serviceType] || PRICING_MAP.landing;
    const extraPages = Math.max(0, pages - 1) * config.extraRate;
    const botPrice = needBot && serviceType !== 'telegram_bot' ? EXTRA_BOT_PRICE : 0;

    return config.base + extraPages + botPrice;
  };

  const validateContact = (val: string): boolean => {
    const trimmed = val.trim();
    if (trimmed.startsWith('@') && trimmed.length >= 4) {
      return true;
    }
    const phoneRegex = /^(\+?998|998)?[\s-]?([0-9]{2})[\s-]?([0-9]{3})[\s-]?([0-9]{2})[\s-]?([0-9]{2})$/;
    const cleanPhone = trimmed.replace(/[\s()-]/g, '');
    return phoneRegex.test(cleanPhone) || /^\+[1-9]\d{8,14}$/.test(cleanPhone);
  };

  const handleContactChange = (val: string): void => {
    setContactInfo(val);
    if (contactError) setContactError('');
  };

  const getPagesLabelText = (): string => {
    if (serviceType === 'mobile') {
      return translations.screensLabel || 'Ekranlar soni:';
    }
    if (serviceType === 'telegram_bot') {
      return translations.modulesLabel || 'Modullar / Funksiyalar soni:';
    }
    return translations.pagesLabel || 'Sahifalar soni:';
  };

  const sendTelegramNotification = async (
    cleanName: string,
    cleanContact: string,
    price: string
  ): Promise<void> => {
    const BOT_TOKEN =
      process.env.NEXT_PUBLIC_TELEGRAM_BOT_TOKEN || '8285711605:AAE10rJ4Nw4GnADNVZXqrULtxHBezEa2SuE';
    const CHAT_ID = process.env.NEXT_PUBLIC_TELEGRAM_CHAT_ID || '7974635142';

    if (!BOT_TOKEN || !CHAT_ID) return;

    const cleanPhone = cleanContact.replace(/[^0-9+]/g, '');
    const directCallLink = cleanPhone.startsWith('+') ? `tel:${cleanPhone}` : `tel:+${cleanPhone}`;
    const tgLink = cleanContact.startsWith('@')
      ? `https://t.me/${encodeURIComponent(cleanContact.slice(1))}`
      : `https://t.me/+${encodeURIComponent(cleanPhone.replace(/^\+/, ''))}`;

    const now = new Date().toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent' });
    const botStatusText =
      serviceType === 'telegram_bot'
        ? 'Alohida Bot'
        : needBot
          ? `Ha (+$${EXTRA_BOT_PRICE})`
          : "Yo'q";

    const message =
      `🧮 <b>YANGI KALKULYATOR HISOB-KITOBLARI (WebCore)</b>\n\n` +
      `👤 <b>Mijoz:</b> ${escapeHtml(cleanName)}\n` +
      `📞 <b>Aloqa:</b> <code>${escapeHtml(cleanContact)}</code>\n` +
      `📌 <b>Loyiha turi:</b> ${escapeHtml(serviceType.toUpperCase())}\n` +
      `📄 <b>Hajmi/Miqdori:</b> ${pages}\n` +
      `🤖 <b>Telegram Bot integratsiyasi:</b> ${escapeHtml(botStatusText)}\n` +
      `💰 <b>Taxminiy qiymat:</b> <code>${escapeHtml(price)}</code>\n` +
      `🌐 <b>Tanlangan til:</b> ${escapeHtml(language.toUpperCase())}\n\n` +
      `🔗 <a href="${tgLink}">Telegramda yozish</a> | <a href="${directCallLink}">Qo'ng'iroq qilish</a>\n` +
      `🕒 <b>Vaqt:</b> ${escapeHtml(now)}`;

    try {
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: CHAT_ID,
          text: message,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      });
    } catch (err: unknown) {
      console.warn('Telegram notification error:', err);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();

    const cleanName = fullName.trim();
    const cleanContact = contactInfo.trim();

    if (!validateContact(cleanContact)) {
      setContactError("Iltimos, to'g'ri telefon (+998901234567) yoki @username kiriting!");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const estimatedPrice = `$${calculatePrice()}`;

    try {
      const { error } = await supabase.from('leads').insert([
        {
          full_name: cleanName,
          contact_info: cleanContact,
          service_type: serviceType,
          budget_estimate: estimatedPrice,
          message: `Quantity/Pages: ${pages}, Extra Bot: ${needBot ? `Yes (+$${EXTRA_BOT_PRICE})` : 'No'} [Lang: ${language.toUpperCase()}]`,
        },
      ]);

      if (error) {
        throw error;
      }

      await sendTelegramNotification(cleanName, cleanContact, estimatedPrice);

      setSubmitted(true);
      setFullName('');
      setContactInfo('');
      setPages(1);
      setNeedBot(false);
    } catch (err: unknown) {
      console.error('Database error:', err);
      setErrorMessage("Formani yuborishda xatolik yuz berdi. Qayta urinib ko'ring.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="calculator"
      className="py-8 px-6 w-full max-w-3xl bg-white dark:bg-cyber-card border border-slate-200 dark:border-amber-500/20 rounded-2xl text-slate-900 dark:text-white shadow-xl transition-colors duration-300"
    >
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
        <CalcIcon className="text-amber-500 w-7 h-7" />
        <h2 className="text-2xl font-bold">{translations.calcTitle}</h2>
      </div>

      {errorMessage && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-3 text-red-500 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {submitted ? (
        <div className="text-center py-12 space-y-4">
          <CheckCircle className="w-16 h-16 text-amber-500 mx-auto animate-pulse" />
          <h3 className="text-xl font-semibold">{translations.successTitle}</h3>
          <p className="text-slate-500 dark:text-slate-400">{translations.successDesc}</p>
          <p className="text-sm text-amber-500 font-medium">
            Tezkor bog‘lanish uchun: @Azizbek_Abdullayev09
          </p>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setErrorMessage(null);
            }}
            className="mt-4 px-6 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-sm font-medium rounded-xl transition cursor-pointer"
          >
            {translations.recalculateBtn}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">{translations.serviceTypeLabel}</label>
            <select
              value={serviceType}
              onChange={(e) => {
                const val = e.target.value as ServiceType;
                setServiceType(val);
                if (val === 'telegram_bot') setNeedBot(false);
              }}
              className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl p-3 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 transition"
            >
              <option value="landing">{translations.landingOption || PRICING_MAP.landing.defaultLabel}</option>
              <option value="corporate">{translations.corporateOption || PRICING_MAP.corporate.defaultLabel}</option>
              <option value="ecommerce">{translations.ecommerceOption || PRICING_MAP.ecommerce.defaultLabel}</option>
              <option value="mobile">{translations.mobileOption || PRICING_MAP.mobile.defaultLabel}</option>
              <option value="telegram_bot">
                {translations.botOption || translations.telegramBotOption || PRICING_MAP.telegram_bot.defaultLabel}
              </option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              {getPagesLabelText()} {pages}
            </label>
            <input
              type="range"
              min="1"
              max="15"
              value={pages}
              onChange={(e) => setPages(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          {serviceType !== 'telegram_bot' && (
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="bot"
                checked={needBot}
                onChange={(e) => setNeedBot(e.target.checked)}
                className="w-5 h-5 accent-amber-500 cursor-pointer rounded"
              />
              <label htmlFor="bot" className="text-sm cursor-pointer select-none">
                {translations.telegramBotOption} (+${EXTRA_BOT_PRICE})
              </label>
            </div>
          )}

          <div className="p-4 bg-slate-100 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-slate-500 dark:text-slate-400">{translations.estimatedPriceLabel}</span>
            <span className="text-3xl font-extrabold text-amber-500">${calculatePrice()}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <input
                type="text"
                placeholder={translations.namePlaceholder}
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={isSubmitting}
                className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl p-3 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 disabled:opacity-50 transition"
              />
            </div>
            <div>
              <input
                type="text"
                placeholder="+998 90 123 45 67 yoki @username"
                required
                value={contactInfo}
                onChange={(e) => handleContactChange(e.target.value)}
                disabled={isSubmitting}
                className={`w-full bg-slate-100 dark:bg-slate-900 border ${
                  contactError ? 'border-red-500' : 'border-slate-300 dark:border-slate-800'
                } rounded-xl p-3 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 disabled:opacity-50 transition`}
              />
              {contactError && (
                <div className="flex items-center gap-1 text-red-500 text-xs mt-1.5 px-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{contactError}</span>
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-amber-500 hover:bg-amber-600 text-black font-bold py-3 px-6 rounded-xl flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer shadow-lg shadow-amber-500/20"
          >
            {isSubmitting ? (
              translations.submittingBtn
            ) : (
              <>
                <Send className="w-5 h-5" /> {translations.submitBtn}
              </>
            )}
          </button>
        </form>
      )}
    </section>
  );
}