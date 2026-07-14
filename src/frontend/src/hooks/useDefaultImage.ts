// hooks/useDefaultImage.ts
import { useState, useEffect } from 'react';

export const useDefaultImage = (title: string, imagePath?: string) => {
  const [defaultImageUrl, setDefaultImageUrl] = useState<string>("");

  const generateDefaultImage = (title: string): string => {
    // Adjust font size based on title length
    let fontSize = 48;
    if (title.length > 20) fontSize = 36;
    if (title.length > 30) fontSize = 28;
    if (title.length > 40) fontSize = 24;

    // Escape HTML entities in title
    const escapedTitle = title
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');

    const svg = `
      <svg width="800" height="600" viewBox="0 0 800 600" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="800" height="600" fill="#000000"/>
        <text x="400" y="300" fill="white" font-family="Inter, system-ui, sans-serif" font-size="${fontSize}" font-weight="500" text-anchor="middle" dominant-baseline="middle">${escapedTitle}</text>
      </svg>
    `;
    
    return `data:image/svg+xml;base64,${btoa(svg)}`;
  };

  useEffect(() => {
    if (!imagePath || imagePath.trim() === '') {
      const defaultImg = generateDefaultImage(title);
      setDefaultImageUrl(defaultImg);
    }
  }, [title, imagePath]);

  return {
    defaultImageUrl,
    shouldUseDefault: !imagePath || imagePath.trim() === '',
    getImageSrc: (): string => {
      if (imagePath && imagePath.trim() !== '') {
        return imagePath;
      }
      return defaultImageUrl || generateDefaultImage(title);
    }
  };
};