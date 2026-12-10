import { useState } from 'react';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import type { CustomClassProps } from '../../lib/types';

export interface FaqItem {
  question: string;
  answer: string;
}

export interface NoraFaqProps extends CustomClassProps {
  eyebrow?: string;
  title?: string;
  items?: FaqItem[];
}

const DEFAULT_FAQ: FaqItem[] = [
  {
    question: 'كم تستغرق مدة الشحن والتوصيل؟',
    answer: 'التوصيل داخل المدن الرئيسية خلال 24 ساعة، وبقية المناطق خلال 2 إلى 3 أيام عمل.',
  },
  {
    question: 'هل يتوفر الدفع بالتقسيط؟',
    answer: 'نعم، يمكنك تقسيم فاتورتك على 4 دفعات بدون فوائد عبر تابي وتمارا.',
  },
  {
    question: 'ما هي سياسة الاستبدال والاسترجاع؟',
    answer: 'نوفر لك استبدالاً واسترجاعاً سهلاً خلال 7 أيام وفق سياسة المتجر.',
  },
];

export function NoraFaq({
  eyebrow = 'إجابات سريعة',
  title = 'الأسئلة الشائعة',
  items,
  custom_class,
  className,
}: NoraFaqProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const faqList = items && items.length > 0 ? items : DEFAULT_FAQ;

  return (
    <section className={sanitizeCustomClass('th-section', 'th-faq', custom_class, className)}>
      <div className="th-container">
        <div className="th-section__head th-section__head--centered">
          <div>
            {eyebrow && <span className="th-section__eyebrow">{eyebrow}</span>}
            <h2 className="th-section__title">{title}</h2>
          </div>
        </div>

        <div className="th-faq__list">
          {faqList.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `th-faq-panel-${idx}`;
            const buttonId = `th-faq-btn-${idx}`;

            return (
              <div
                key={`${item.question}-${idx}`}
                className={sanitizeCustomClass('th-faq__item', isOpen && 'th-faq__item--open')}
              >
                <button
                  id={buttonId}
                  type="button"
                  className="th-faq__q"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                >
                  <span>{item.question}</span>
                  <span className="th-faq__icon" aria-hidden="true">
                    +
                  </span>
                </button>
                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className="th-faq__a"
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
