import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { display?: string; variant?: string; size?: string };

export function Button({ display, variant, size, className, ...props }: ButtonProps) {
  return <button type="button" className={`demo-button ${variant ?? 'fill'}`} {...props} />;
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  labelOption?: string;
  variant?: string;
  hasError?: boolean;
  help?: ReactNode;
};

export function TextField({ label, labelOption, variant, hasError, help, ...props }: TextFieldProps) {
  return (
    <label className="demo-field">
      <span>{label}</span>
      <input {...props} aria-invalid={hasError} />
      {help && <small>{help}</small>}
    </label>
  );
}

function Line({ checked, onCheckedChange }: { checked: boolean; onCheckedChange: (checked: boolean) => void }) {
  return <input type="checkbox" checked={checked} onChange={(e) => onCheckedChange(e.target.checked)} />;
}

export const Checkbox = { Line };

export function TDSMobileAITProvider({ children }: { children: ReactNode; brandPrimaryColor?: string }) {
  return <>{children}</>;
}
