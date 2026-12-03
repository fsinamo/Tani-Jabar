import React from 'react';
import type {CommodityCategory} from '../types';

interface VegetableIconProps {
  commodityId: string;
  category: CommodityCategory;
}

export const VegetableIcon: React.FC<VegetableIconProps> = ({commodityId, category}) => {
  const bgClass =
    category === 'cabai-bumbu'
      ? 'bg-rose-100 text-rose-700'
      : category === 'sayur-daun'
        ? 'bg-emerald-100 text-emerald-700'
        : 'bg-amber-100 text-amber-700';

  const renderGraphic = () => {
    if (commodityId.includes('cabai')) {
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none" aria-hidden="true">
          <path d="M23 9C23 6 25 4 28 4" stroke="#15803D" strokeWidth="2.5" strokeLinecap="round" />
          <path
            d="M24 10C28 11 30 16 27 22C24 28 16 33 11 34C10 34 10 32 12 29C15 24 17 19 18 14C19 11 21 9 24 10Z"
            fill="#E11D48"
          />
          <path d="M20 10C22 9 25 9 26 11" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    }
    if (commodityId.includes('bawang')) {
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none" aria-hidden="true">
          <path d="M20 6V12" stroke="#65A30D" strokeWidth="2.5" strokeLinecap="round" />
          <path
            d="M20 11C13 15 10 21 10 26C10 31.5 14.5 35 20 35C25.5 35 30 31.5 30 26C30 21 27 15 20 11Z"
            fill="#9333EA"
          />
          <path d="M20 12C17 17 16 24 18 33" stroke="#D8B4FE" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M20 12C23 17 24 24 22 33" stroke="#D8B4FE" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    }
    if (commodityId.includes('tomat')) {
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none" aria-hidden="true">
          <circle cx="20" cy="23" r="11.5" fill="#EF4444" />
          <path d="M14 13L20 16L26 13L22 10L20 7L18 10L14 13Z" fill="#15803D" />
          <path d="M14 19C13 21 13 24 15 26" stroke="#FCA5A5" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    }
    if (commodityId.includes('kubis') || commodityId.includes('sawi') || commodityId.includes('bayam')) {
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none" aria-hidden="true">
          <circle cx="20" cy="21" r="12" fill="#16A34A" />
          <path d="M12 18C15 13 25 13 28 18" stroke="#BBF7D0" strokeWidth="2" strokeLinecap="round" />
          <path d="M14 25C17 20 23 20 26 25" stroke="#BBF7D0" strokeWidth="2" strokeLinecap="round" />
          <path d="M20 12V32" stroke="#DCFCE7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    }
    if (commodityId.includes('wortel')) {
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none" aria-hidden="true">
          <path d="M20 6V12M16 7L19 12M24 7L21 12" stroke="#16A34A" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M14 13C14 11 26 11 26 13L21 35C20.5 36.5 19.5 36.5 19 35L14 13Z" fill="#EA580C" />
          <path d="M17 18H21M18 24H21" stroke="#FED7AA" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    }
    if (commodityId.includes('kentang')) {
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none" aria-hidden="true">
          <ellipse cx="20" cy="21" rx="12" ry="9" transform="rotate(-12 20 21)" fill="#D97706" />
          <circle cx="15" cy="19" r="1.3" fill="#FEF3C7" />
          <circle cx="24" cy="23" r="1.3" fill="#FEF3C7" />
          <circle cx="22" cy="17" r="1.1" fill="#FEF3C7" />
        </svg>
      );
    }
    if (commodityId.includes('terong')) {
      return (
        <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none" aria-hidden="true">
          <path d="M20 6V11" stroke="#15803D" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M16 11L20 14L24 11L22 9H18L16 11Z" fill="#16A34A" />
          <path
            d="M17 12C15 19 14 27 17 32C19 35 23 35 25 31C27 25 25 18 23 12H17Z"
            fill="#7E22CE"
          />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none" aria-hidden="true">
        <path
          d="M12 28C12 18 18 11 28 11C28 21 22 28 12 28Z"
          fill="#10B981"
        />
        <path d="M12 28C16 23 21 18 26 13" stroke="#ECFDF5" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  };

  return (
    <div
      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${bgClass}`}
      aria-hidden="true"
    >
      {renderGraphic()}
    </div>
  );
};
