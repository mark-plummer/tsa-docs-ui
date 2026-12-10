import { ICONS } from '../icons';

export type IconName = keyof typeof ICONS;

/** Inline SVG icon. Colour follows `currentColor`, so callers set it with CSS. */
export const Icon = ({ name, size = 16 }: { name: IconName; size?: number }) => {
  const icon = ICONS[name];
  return (
    <svg
      className="fa-icon"
      width={size}
      height={size}
      viewBox={icon.viewBox}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      // Static, trusted markup from icons.ts (never model output).
      dangerouslySetInnerHTML={{ __html: icon.body }}
    />
  );
};
