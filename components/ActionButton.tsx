import type {ButtonHTMLAttributes} from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {variant?: 'primary'|'secondary'|'danger'|'quiet'};

export function ActionButton({variant='primary',className='',type='button',...props}:Props){
  return <button type={type} className={`ink-button ink-button--${variant} ${className}`} {...props}/>;
}
