/**
 * Bootstrap CSS class strings that must not appear in runtime simulator markup.
 */
export const BOOTSTRAP_CLASS_DENYLIST = [
    'card-header',
    'card-body',
    'list-group',
    'list-group-item',
    'list-group-flush',
    'btn-group',
    'btn-light',
    'btn btn-',
    'btn-link',
    'badge bg-',
    'dropdown-menu',
    'dropdown-item',
    'form-control',
    'bg-primary-subtle',
    'bg-body-secondary',
    'bg-body-tertiary',
    'bg-light',
    'bg-white',
    'bg-primary',
    'bg-secondary',
    'bg-dark',
    'border-warning',
    'border-danger',
    'border-secondary',
    'd-flex',
    'text-muted',
    'text-body',
    'text-dark',
    'text-break',
    'fw-bold',
    'fw-semibold',
    'flex-grow-1',
    'flex-shrink-0',
    'min-h-0',
    'list-unstyled',
    'rounded-0',
    'shadow-sm',
    'visually-hidden',
] as const;

export function classNameContainsBootstrapToken(className: unknown): string | null {
    if (typeof className !== 'string') return null;
    const tokens = className.split(/\s+/);
    for (const token of tokens) {
        for (const denied of BOOTSTRAP_CLASS_DENYLIST) {
            if (denied.endsWith('-') || denied.includes(' ')) {
                if (className.includes(denied)) return denied;
                continue;
            }
            if (token === denied || token.startsWith(`${denied}-`)) {
                return denied;
            }
        }
        if (
            token === 'card' ||
            token === 'badge' ||
            token === 'btn' ||
            token === 'rounded' ||
            token === 'small'
        ) {
            return token;
        }
    }
    return null;
}

export function collectBootstrapViolations(container: ParentNode): string[] {
    const violations: string[] = [];
    for (const element of container.querySelectorAll('[class]')) {
        const match = classNameContainsBootstrapToken(element.getAttribute('class'));
        if (match) violations.push(match);
    }
    return violations;
}
