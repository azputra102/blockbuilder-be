// types/date.ts
export type DateFormat = 'DD MM YYYY' | 'DD MMM YYYY';

export interface DateFormatterOptions {
  format?: DateFormat;
  locale?: string;
  separator?: string;
}

export interface DateDisplayProps {
  date: string | Date | undefined | null;
  format?: DateFormat;
  locale?: string;
  separator?: string;
  className?: string;
}