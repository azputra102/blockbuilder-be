// utils/dateFormatter.ts
import { DateFormatterOptions } from '@/types/date';

export class DateFormatter {
  /**
   * Format date to DD MM YYYY
   */
  static toDDMMYYYY(date: string | Date | undefined | null, separator: string = ' '): string {
    if (!date) return 'N/A'; // Handle null/undefined
    
    const d = new Date(date);
    if (isNaN(d.getTime())) return 'Invalid Date';
    
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    
    return `${day}${separator}${month}${separator}${year}`;
  }

  /**
   * Format date to DD MMM YYYY
   */
  static toDDMMMYYYY(
    date: string | Date | undefined | null, 
    locale: string = 'en-US', 
    separator: string = ' '
  ): string {
    if (!date) return 'N/A'; // Handle null/undefined
    
    const d = new Date(date);
    if (isNaN(d.getTime())) return 'Invalid Date';
    
    const day = String(d.getDate()).padStart(2, '0');
    const month = d.toLocaleDateString(locale, { month: 'short' });
    const year = d.getFullYear();
    
    return `${day}${separator}${month}${separator}${year}`;
  }

  /**
   * Format date with optional
   */
  static format(date: string | Date | undefined | null, options: DateFormatterOptions = {}): string {
    if (!date) return 'N/A'; // Handle null/undefined
    
    const {
      format = 'DD MMM YYYY',
      locale = 'en-US',
      separator = ' '
    } = options;

    switch (format) {
      case 'DD MM YYYY':
        return this.toDDMMYYYY(date, separator);
      case 'DD MMM YYYY':
        return this.toDDMMMYYYY(date, locale, separator);
      default:
        return this.toDDMMMYYYY(date, locale, separator);
    }
  }
}