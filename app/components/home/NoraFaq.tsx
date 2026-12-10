import { useState } from 'react';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import type { CustomClassProps } from '../../lib/types';

export interface FaqItem {
  question: string;
  answer: string;
}

export interface NoraFaqData extends CustomClassProps {
  eyebrow?: string;
  title?: string;
  items?: FaqItem[];
}

export interface NoraFaqProps extends NoraFaqData {
  data?: NoraFaqData;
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

export function NoraFaq(props: NoraFaqProps) {
  const config: NoraFaqData = props.data ?? props;
  const {
    eyebrow = 'إجابات سريعة',
    title = 'الأسئلة الشائعة',
    items,
    hide_on_mobile = false,
    custom_class,
    className,
  } = config;

  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const faqList = items && items.length > 0 ? items : DEFAULT_FAQ;

  return (
    <section
      className={sanitizeCustomClass(
        'th-section',
        'th-faq',
        hide_on_mobile && 'th-hide-mobile',
        custom_class,
        className,
      )}
    >
      <div className="th-container">
        <div className="th-section__head th-section__head--centered">
          <div className="th-section__head-group th-section__head-group--centered">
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
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </span>
                </button>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  className="th-faq__a-wrap"
                  hidden={!isOpen}
                >
                  <div className="th-faq__a">{item.answer}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
