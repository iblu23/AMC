# Accessibility Implementation Guide

## WCAG 2.1 AA Compliance

This document outlines the accessibility features implemented in the Art Medical Center website to ensure WCAG 2.1 AA compliance.

## Table of Contents

1. [Keyboard Navigation](#keyboard-navigation)
2. [Screen Reader Support](#screen-reader-support)
3. [ARIA Roles and Labels](#aria-roles-and-labels)
4. [Focus Management](#focus-management)
5. [Color Contrast](#color-contrast)
6. [Forms and Inputs](#forms-and-inputs)
7. [Images and Media](#images-and-media)
8. [Testing](#testing)

## Keyboard Navigation

### Skip to Main Content

A "Skip to main content" link is provided at the top of every page:

```tsx
<a
  href="#main-content"
  className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50"
>
  Skip to main content
</a>

<main id="main-content" tabIndex={-1}>
  {/* Page content */}
</main>
```

### Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Tab` | Move focus forward |
| `Shift + Tab` | Move focus backward |
| `Enter` | Activate focused element |
| `Escape` | Close modals/overlays |
| `Arrow Keys` | Navigate within components |

### Implementation

Use the `useKeyboardNavigation` hook:

```typescript
import { useKeyboardNavigation } from '@/hooks/useKeyboardNavigation';

useKeyboardNavigation({
  onEscape: () => setIsOpen(false),
  onEnter: () => handleSubmit(),
  onArrowUp: () => navigatePrevious(),
  onArrowDown: () => navigateNext(),
  enabled: isModalOpen
});
```

## Screen Reader Support

### Live Regions

Dynamic content changes are announced to screen readers:

```typescript
import { announceToScreenReader } from '@/utils/accessibility';

// Polite announcement (doesn't interrupt)
announceToScreenReader('Form submitted successfully', 'polite');

// Assertive announcement (interrupts current reading)
announceToScreenReader('Error: Please fix the form', 'assertive');
```

### Screen Reader Only Content

Use the `sr-only` class for screen reader-only content:

```tsx
<span className="sr-only">
  Current page: Home
</span>
```

### Semantic HTML

Always use semantic HTML elements:

```tsx
// ✅ Good
<nav aria-label="Main navigation">
  <ul>
    <li><a href="/">Home</a></li>
  </ul>
</nav>

// ❌ Bad
<div className="nav">
  <div className="link">Home</div>
</div>
```

## ARIA Roles and Labels

### Navigation

```tsx
<nav aria-label="Main navigation">
  <ul role="list">
    <li role="listitem">
      <a href="/" aria-current="page">Home</a>
    </li>
  </ul>
</nav>
```

### Buttons

```tsx
<button
  aria-label="Close modal"
  aria-expanded={isOpen}
  aria-controls="modal-content"
  onClick={handleClose}
>
  <X aria-hidden="true" />
</button>
```

### Forms

```tsx
<form role="form" aria-labelledby="form-title">
  <h2 id="form-title">Contact Form</h2>
  
  <label htmlFor="name">
    Name
    <span aria-label="required">*</span>
  </label>
  <input
    id="name"
    type="text"
    aria-required="true"
    aria-invalid={hasError}
    aria-describedby={hasError ? "name-error" : undefined}
  />
  {hasError && (
    <div id="name-error" role="alert">
      Please enter your name
    </div>
  )}
</form>
```

### Modals

```tsx
<div
  role="dialog"
  aria-modal="true"
  aria-labelledby="modal-title"
  aria-describedby="modal-description"
>
  <h2 id="modal-title">Modal Title</h2>
  <p id="modal-description">Modal description</p>
</div>
```

## Focus Management

### Focus Trap

Trap focus within modals using the `useFocusTrap` hook:

```typescript
import { useFocusTrap } from '@/hooks/useFocusTrap';

function Modal({ isOpen, onClose }) {
  const modalRef = useFocusTrap(isOpen);
  
  return (
    <div ref={modalRef} role="dialog" aria-modal="true">
      {/* Modal content */}
    </div>
  );
}
```

### Focus Indicators

All interactive elements have visible focus indicators:

```css
/* Global focus styles */
*:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

/* Custom focus styles */
.button:focus-visible {
  ring: 2px;
  ring-color: primary;
  ring-offset: 2px;
}
```

### Focus Management on Route Change

Focus is automatically moved to main content on route changes:

```tsx
<main id="main-content" tabIndex={-1}>
  {/* Content */}
</main>
```

## Color Contrast

### Contrast Ratios

All text meets WCAG AA contrast requirements:

- **Normal text**: Minimum 4.5:1
- **Large text** (18pt+): Minimum 3:1
- **UI components**: Minimum 3:1

### Color Palette

```css
/* Primary colors with sufficient contrast */
--primary: #6f4d7c;        /* Contrast ratio: 5.2:1 on white */
--text-primary: #1a1a1a;   /* Contrast ratio: 16:1 on white */
--text-secondary: #4a4a4a; /* Contrast ratio: 9.7:1 on white */
```

### Testing Contrast

Use browser DevTools or online tools:
- Chrome DevTools Accessibility Panel
- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)
- [Colour Contrast Analyser](https://www.tpgi.com/color-contrast-checker/)

## Forms and Inputs

### Labels

All inputs have associated labels:

```tsx
// ✅ Good - Explicit label
<label htmlFor="email">Email Address</label>
<input id="email" type="email" />

// ✅ Good - Implicit label
<label>
  Email Address
  <input type="email" />
</label>

// ❌ Bad - No label
<input type="email" placeholder="Email" />
```

### Error Messages

Error messages are associated with inputs:

```tsx
<input
  id="email"
  type="email"
  aria-invalid={hasError}
  aria-describedby="email-error"
/>
{hasError && (
  <div id="email-error" role="alert">
    Please enter a valid email address
  </div>
)}
```

### Required Fields

Required fields are clearly marked:

```tsx
<label htmlFor="name">
  Name
  <span aria-label="required" className="text-red-500">*</span>
</label>
<input
  id="name"
  type="text"
  required
  aria-required="true"
/>
```

### Field Instructions

Provide clear instructions:

```tsx
<label htmlFor="password">Password</label>
<input
  id="password"
  type="password"
  aria-describedby="password-requirements"
/>
<div id="password-requirements">
  Must be at least 8 characters with one number and one special character
</div>
```

## Images and Media

### Alt Text

All images have descriptive alt text:

```tsx
// ✅ Good - Descriptive alt text
<img
  src="/team/doctor.jpg"
  alt="Dr. Jane Smith, plastic surgeon, smiling in white coat"
/>

// ✅ Good - Decorative image
<img
  src="/decorative-pattern.svg"
  alt=""
  role="presentation"
/>

// ❌ Bad - Generic alt text
<img src="/team/doctor.jpg" alt="doctor" />
```

### Icons

Icons are properly labeled:

```tsx
// Icon with text
<button>
  <Search aria-hidden="true" />
  <span>Search</span>
</button>

// Icon-only button
<button aria-label="Search">
  <Search aria-hidden="true" />
</button>
```

### Video and Audio

Media elements have captions and transcripts:

```tsx
<video controls>
  <source src="video.mp4" type="video/mp4" />
  <track
    kind="captions"
    src="captions.vtt"
    srclang="en"
    label="English"
  />
</video>
```

## Testing

### Automated Testing

Run automated accessibility tests:

```bash
# Run tests with accessibility checks
npm run test

# Test specific component
npm run test -- Contact.test.tsx
```

### Manual Testing

#### Keyboard Navigation Test

1. Disconnect mouse/trackpad
2. Navigate entire site using only keyboard
3. Verify all interactive elements are reachable
4. Check focus indicators are visible
5. Test modal focus trapping

#### Screen Reader Test

**macOS (VoiceOver)**:
```bash
# Enable VoiceOver
Cmd + F5

# Navigate
Ctrl + Option + Arrow Keys

# Interact
Ctrl + Option + Space
```

**Windows (NVDA)**:
```bash
# Start NVDA
Ctrl + Alt + N

# Navigate
Arrow Keys

# Interact
Enter
```

#### Color Contrast Test

1. Use Chrome DevTools Accessibility Panel
2. Check all text elements
3. Verify UI components meet 3:1 ratio
4. Test with color blindness simulators

### Browser Testing

Test in multiple browsers:
- Chrome/Edge (Chromium)
- Firefox
- Safari
- Mobile browsers (iOS Safari, Chrome Mobile)

### Assistive Technology Testing

Test with:
- Screen readers (NVDA, JAWS, VoiceOver)
- Screen magnifiers
- Voice control
- Switch access

## Common Patterns

### Accessible Button

```tsx
interface ButtonProps {
  children: React.ReactNode;
  onClick: () => void;
  ariaLabel?: string;
  disabled?: boolean;
}

function Button({ children, onClick, ariaLabel, disabled }: ButtonProps) {
  return (
    <button
      onClick={onClick}
      aria-label={ariaLabel}
      disabled={disabled}
      aria-disabled={disabled}
      className="focus-visible:ring-2 focus-visible:ring-primary"
    >
      {children}
    </button>
  );
}
```

### Accessible Modal

```tsx
function Modal({ isOpen, onClose, title, children }) {
  const modalRef = useFocusTrap(isOpen);
  
  useKeyboardNavigation({
    onEscape: onClose,
    enabled: isOpen
  });
  
  useEffect(() => {
    if (isOpen) {
      announceToScreenReader(`${title} dialog opened`, 'polite');
    }
  }, [isOpen, title]);
  
  if (!isOpen) return null;
  
  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <h2 id="modal-title">{title}</h2>
      {children}
      <button onClick={onClose} aria-label="Close dialog">
        Close
      </button>
    </div>
  );
}
```

### Accessible Navigation

```tsx
function Navigation() {
  const location = useLocation();
  
  return (
    <nav aria-label="Main navigation">
      <ul role="list">
        {navItems.map(item => (
          <li key={item.href} role="listitem">
            <Link
              to={item.href}
              aria-current={location.pathname === item.href ? 'page' : undefined}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
```

## Resources

### WCAG Guidelines
- [WCAG 2.1 Quick Reference](https://www.w3.org/WAI/WCAG21/quickref/)
- [WebAIM WCAG Checklist](https://webaim.org/standards/wcag/checklist)

### Testing Tools
- [axe DevTools](https://www.deque.com/axe/devtools/)
- [WAVE Browser Extension](https://wave.webaim.org/extension/)
- [Lighthouse](https://developers.google.com/web/tools/lighthouse)

### Learning Resources
- [A11y Project](https://www.a11yproject.com/)
- [MDN Accessibility](https://developer.mozilla.org/en-US/docs/Web/Accessibility)
- [Inclusive Components](https://inclusive-components.design/)

---

**Maintained by**: Development Team  
**Last Updated**: January 2026  
**WCAG Version**: 2.1 Level AA
