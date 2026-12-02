import React from 'react';
import { Link, useNavigate, type LinkProps } from 'react-router-dom';
import { navigateWithTransition, prefetchRoute } from '../lib/routePrefetch';

interface SmartLinkProps extends LinkProps {
  direction?: 'forward' | 'back';
  disableViewTransition?: boolean;
}

export function SmartLink({
  to,
  onClick,
  onMouseEnter,
  onFocus,
  onTouchStart,
  direction = 'forward',
  disableViewTransition = false,
  target,
  ...rest
}: SmartLinkProps) {
  const navigate = useNavigate();

  const handlePrefetch = () => {
    prefetchRoute(to);
  };

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      disableViewTransition ||
      target === '_blank' ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      e.button !== 0
    ) {
      return;
    }
    e.preventDefault();
    navigateWithTransition(navigate, to, {
      replace: rest.replace,
      state: rest.state,
      direction,
    });
  };

  return (
    <Link
      to={to}
      target={target}
      onMouseEnter={(e) => {
        handlePrefetch();
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        handlePrefetch();
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        handlePrefetch();
        onTouchStart?.(e);
      }}
      onClick={handleClick}
      {...rest}
    />
  );
}
