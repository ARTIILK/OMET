# Modular Test Platform Frontend

This repository is a production-ready frontend skeleton for a modular test platform. It provides authentication, RBAC, a dashboard shell, dynamic plugin registry and loading, theme switching and an example plugin.

Note: A complete, non-summarized implementation log of the session has been saved to `IMPLEMENTATION_LOG.md` in the project root. See that file for a full record of environment, files added/modified, commands run, and test outputs.

Tech stack:
- React 18 + TypeScript
- Vite
- Tailwind CSS
- Zustand (state)
- React Router
- Framer Motion

Key features implemented:
- Plugin interface and registry (auto-detected via Vite `import.meta.glob`)
- Dynamic plugin loading and lazy mounting inside the dashboard
- RBAC checks for plugin visibility
- Theme switching (3 professional themes) persisted in `localStorage`
- Collapsible sidebar driven by registry
- Error boundaries, Suspense fallbacks, and code-splitting
- Example plugin: `jee-mains-mock_v1` with a nested analytics sub-plugin

Getting started

1. Install dependencies

```bash
cd frontend
npm install
```

2. Run dev server

```bash
npm run dev
```

3. Quick developer helpers

- On the browser console you can run `__auth.loginAs('admin')` or `'staff'` or `'student'` to switch users.
- Themes are persisted; change from the UI under settings (planned) or via `localStorage.setItem('app-theme-v1', 'dark-pro')`.

Notes for extension
- Add new plugin in `src/plugins/<plugin-id>/index.ts` exporting `metadata` and a default React component.
- The registry will auto-discover new plugins at build-time.
# React Custom Card Components Application

A modern, feature-rich React application showcasing custom card components, beautiful UI design, and smooth animations with multiple theme support.

## 🎨 Features

### Custom Components
- **Card Component** - Versatile card system with 4 design variants:
  - `default` - Standard card with subtle styling and borders
  - `glass` - Glassmorphism effect with backdrop blur
  - `gradient` - Gradient background with radial glow
  - `glow` - Elevated card with glowing top border
- **Button Component** - 4 variants (primary, secondary, outline, ghost) with multiple sizes
- **Input Component** - Form inputs with labels, icons, error states, and validation feedback
- **DynamicIsland Component** - macOS-inspired collapsible navigation with clock, theme picker, and page navigation

### Pages

1. **Login Page** (`/`)
   - Beautiful glassmorphic login form
   - Email and password validation
   - Remember me checkbox & forgot password link
   - Feature cards highlighting app benefits
   - Floating logo animation

2. **Base Page** (`/base`) - Dashboard
   - Hero section with gradient text
   - Stats grid displaying metrics with trend indicators
   - Quick action cards with gradient backgrounds
   - Recent activity feed with colored indicators
   - Call-to-action section linking to component lab

3. **Test Page** (`/test`) - Component Laboratory
   - Card variant showcase with descriptions
   - Interactive selectable cards with color borders
   - Featured complex card layouts with badge system
   - Multi-column grid card demonstrations
   - Comprehensive component testing environment

4. **Void Page** (`/void`) - Placeholder
   - Empty page reserved for future features

### Dynamic Island Navigation
- **Expandable/Collapsible UI** - Click to toggle between expanded and collapsed states
- **Live Clock** - Real-time display with date and time
- **Theme Picker** - 4 unique themes:
  - BW Grayscale - Professional gray tones
  - Sunrise Glow - Warm orange vibrant light
  - Sunset Dark - Rose-tinted dark theme
  - Midnight Dark - Pure OLED dark theme
- **Page Navigation** - Quick access to all pages with descriptions
- **Tooltips** - Contextual hover information on interactive elements

## � Design System

### Color Themes (CSS Custom Properties)

**BW Grayscale** (Default)
- Dark monochrome aesthetic with white accents
- Professional and minimalist

**Sunrise Glow**
- Warm orange primary color (#f97316)
- Light cream background for daytime use

**Sunset Dark**
- Rose/pink primary color (#f43f5e)
- Dark slate backgrounds with purple gradients

**Midnight Dark**
- Cyan primary color (#38bdf8)
- Pure dark backgrounds optimized for OLED

### Spacing System
```css
--spacing-xs: 0.25rem    /* 4px */
--spacing-sm: 0.5rem     /* 8px */
--spacing-md: 1rem       /* 16px */
--spacing-lg: 1.5rem     /* 24px */
--spacing-xl: 2rem       /* 32px */
--spacing-2xl: 3rem      /* 48px */
```

### Border Radius
```css
--radius-sm: 0.375rem    /* 6px */
--radius-md: 0.5rem      /* 8px */
--radius-lg: 0.75rem     /* 12px */
--radius-xl: 1rem        /* 16px */
--radius-full: 9999px    /* Pill-shaped */
```

### Animations
```css
--transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1)
--transition-base: 250ms cubic-bezier(0.4, 0, 0.2, 1)
--transition-slow: 350ms cubic-bezier(0.4, 0, 0.2, 1)
```

## 🚀 Getting Started

### Prerequisites
- Node.js 16+ 
- npm or yarn package manager

### Installation
```bash
npm install
```

### Development Server
```bash
npm run dev
```
Navigate to `http://localhost:5173/` in your browser.

### Build for Production
```bash
npm run build
```

### Preview Production Build
```bash
npm run preview
```

### Lint Code
```bash
npm run lint
```

## 📁 Project Structure

```
src/
├── components/
│   ├── Card.tsx              # Card component & sub-components
│   ├── Card.css             # Card styles & variants
│   ├── Button.tsx           # Button component
│   ├── Button.css           # Button styles & variants
│   ├── Input.tsx            # Input form component
│   ├── Input.css            # Input styles & states
│   ├── DynamicIsland.tsx    # Expand/collapse navigation
│   ├── DynamicIsland.css    # Island styles & animations
│   └── index.ts             # Component exports
├── pages/
│   ├── LoginPage.tsx        # Login authentication page
│   ├── LoginPage.css        # Login styles
│   ├── BasePage.tsx         # Dashboard page
│   ├── BasePage.css         # Dashboard styles
│   ├── TestPage.tsx         # Component showcase page
│   ├── TestPage.css         # Test page styles
│   ├── VoidPage.tsx         # Placeholder page
│   └── VoidPage.css         # Void page styles
├── App.tsx                  # Router configuration
├── main.tsx                 # Application entry point
└── index.css                # Global styles & design system
```

## 💻 Usage Examples

### Basic Card
```tsx
import { Card, CardBody, CardTitle, CardDescription } from './components';

export function MyComponent() {
  return (
    <Card variant="glass" hoverable>
      <CardBody>
        <CardTitle>Welcome</CardTitle>
        <CardDescription>This is a beautiful card</CardDescription>
      </CardBody>
    </Card>
  );
}
```

### Card with Full Structure
```tsx
<Card variant="glow">
  <CardHeader>
    <CardTitle>Premium Features</CardTitle>
  </CardHeader>
  <CardBody>
    <CardDescription>Unlock all features</CardDescription>
  </CardBody>
  <CardFooter>
    <Button variant="primary">Get Started</Button>
  </CardFooter>
</Card>
```

### Interactive Button
```tsx
<Button 
  variant="primary" 
  size="lg" 
  onClick={() => console.log('Clicked!')}
  fullWidth
>
  Click Me
</Button>
```

### Form Input with Validation
```tsx
<Input
  type="email"
  label="Email Address"
  placeholder="Enter your email"
  icon={<span>📧</span>}
  error={error ? 'Invalid email' : ''}
  required
  onChange={handleChange}
/>
```

## � Component API

### Card Props
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `variant` | `'default' \| 'glass' \| 'gradient' \| 'glow'` | `'default'` | Card style variant |
| `hoverable` | `boolean` | `false` | Enable hover lift effect |
| `onClick` | `() => void` | - | Click handler function |
| `className` | `string` | `''` | Additional CSS classes |
| `children` | `ReactNode` | required | Card content |

### Button Props
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `variant` | `'primary' \| 'secondary' \| 'outline' \| 'ghost'` | `'primary'` | Button style |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Button size |
| `fullWidth` | `boolean` | `false` | Stretch to full width |
| `disabled` | `boolean` | `false` | Disable button |
| `onClick` | `() => void` | - | Click handler |
| `type` | `'button' \| 'submit' \| 'reset'` | `'button'` | HTML button type |

### Input Props
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `type` | `string` | `'text'` | Input type (text, email, password, etc.) |
| `label` | `string` | - | Input label text |
| `placeholder` | `string` | - | Placeholder text |
| `value` | `string` | - | Input value |
| `onChange` | `(e: ChangeEvent) => void` | - | Change handler |
| `error` | `string` | `''` | Error message to display |
| `icon` | `ReactNode` | - | Icon to display in input |
| `required` | `boolean` | `false` | Mark as required field |
| `disabled` | `boolean` | `false` | Disable input |

## 🎨 Visual Effects

### Glassmorphism
- Backdrop blur filter applied to cards and components
- Semi-transparent backgrounds for depth
- Subtle border with 10% opacity white

### Gradient Overlays
- Primary gradient from indigo to purple
- Applied to text, buttons, and card accents
- Dynamic theme-aware gradients

### Glow Effects
- Box shadow with theme-aware colors
- Applied on hover for interactive feedback
- Smooth transitions between states

### Animations
- **Fade In** - Pages load with smooth opacity transition
- **Float** - Logo animation on login page
- **Background Move** - Subtle animated background gradient
- **Pulse** - Loading state animation utility

## 📱 Responsive Breakpoints

### Mobile First Approach
- **Mobile** - < 768px
- **Tablet** - 768px - 1199px  
- **Desktop** - 1200px+

All components and pages adapt layouts at breakpoints:
- Grid columns adjust from multi to single
- Font sizes reduce on smaller screens
- Padding and margins scale appropriately
- Navigation becomes more compact

## 🔧 Technologies & Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| React | 19.2.0 | UI library |
| TypeScript | ~5.9.3 | Type safety & development |
| Vite | 7.3.1 | Fast build tool & dev server |
| React Router | 7.13.0 | Client-side routing |
| CSS Custom Properties | - | Design system variables |
| Inter Font | Latest | Typography via Google Fonts |

## 🧩 Component Hierarchy

```
App (Router)
├── LoginPage
│   ├── DynamicIsland
│   ├── Card (glass variant)
│   │   └── Input components
│   │   └── Button (primary)
│   └── Feature Cards (glass)
├── BasePage
│   ├── DynamicIsland
│   ├── Stat Cards (glass)
│   ├── Action Cards (gradient)
│   ├── Activity Card (glass)
│   └── CTA Card (glow)
├── TestPage
│   ├── DynamicIsland
│   ├── Variant Cards showcase
│   ├── Interactive Cards
│   ├── Featured Card (glow)
│   └── Grid Cards
└── VoidPage
    └── DynamicIsland
```

## 🎯 Navigation Flow

```
Login Page (/)
    ↓
    [Sign In] → Base Page (/base)
    ↓
[Create New] or [Go to Test Page] → Test Page (/test)
    ↓
[Navigation] → Any Page
```

## 🌙 Theme Implementation

Themes are applied via `data-theme` attribute on `<html>` element:

```tsx
// In DynamicIsland.tsx
document.documentElement.setAttribute('data-theme', theme);
```

CSS selectors match theme:
```css
[data-theme='bw-grayscale'] { /* styles */ }
[data-theme='sunrise'] { /* styles */ }
[data-theme='sunset-dark'] { /* styles */ }
[data-theme='midnight-dark'] { /* styles */ }
```

## 🔐 Form Validation

Login form includes:
- **Email validation** - RFC 5322 regex pattern check
- **Password validation** - Minimum 6 character requirement
- **Error messages** - Real-time user feedback
- **Disabled state** - Submit button state management

## 📊 Performance Optimizations

- React 19 with concurrent rendering
- Vite with SWC for fast transforms
- CSS-in-JS minimized via external stylesheets
- Smooth 60fps animations via CSS transitions
- Hardware acceleration for transforms

## 🎨 Design Highlights

- **Asymmetrical Grid Layouts** - Dynamic responsive columns
- **Neumorphic Shadows** - Subtle depth perception
- **Micro-interactions** - Hover states and transitions
- **Typography Scale** - Hierarchical font sizing
- **Color Psychology** - Theme selection for user preference

## 🚀 Deployment Ready

- TypeScript strict mode enabled
- ESLint configuration included
- Production build optimization
- Responsive design tested across devices
- Accessible component structure

## 📝 License

This project is open source and available under the MIT License.

---

Built with ❤️ using React, TypeScript, Vite, and modern CSS
