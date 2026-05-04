# HisaabAI Styling Consistency Guide

## Overview
This document outlines the consistent styling standards applied across all pages of the HisaabAI application.

## Border Radius Standards

### Primary Radius Values
- **`rounded-xl`** - Primary radius for most interactive elements (buttons, cards, inputs)
- **`rounded-lg`** - Secondary radius (rarely used, prefer `rounded-xl`)
- **`rounded-2xl`** - Large elements like main cards and containers

### Applied To
- **Buttons**: `rounded-xl`
- **Input fields**: `rounded-xl`
- **Card containers**: Use `Card` component (auto-styled)
- **Small badges/pills**: `rounded-lg`
- **Avatar circles**: `rounded-full` or `rounded-xl`
- **Icon containers**: `rounded-xl`

## Component Usage

### Cards
Use the `Card` component from `@/components/ui/card` for consistency:
```jsx
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
  </CardHeader>
  <CardContent>
    Content here
  </CardContent>
</Card>
```

### Buttons
- Primary action: `<Button className="bg-gradient-to-r from-primary to-pink">`
- Secondary: `<Button variant="ghost">`
- Sizes: `size="sm"`, `size="lg"` (default is medium)

### Inputs
- Always use `rounded-xl`
- Background: `bg-white/5` or `bg-muted`
- Border: `border-white/10` or `border-border`
- Focus: `focus:border-primary`

## Color Palette

### Status Colors
- **Halal**: `text-emerald-400` / `bg-emerald-500/20`
- **Doubtful**: `text-yellow-400` / `bg-yellow-500/20`
- **Haram**: `text-red-400` / `bg-red-500/20`

### Backgrounds
- **Primary card**: `bg-white/5` with `border-white/10`
- **Hover state**: `hover:bg-white/10`
- **Muted**: `bg-muted` or `bg-white/5`

### Text
- **Primary**: `text-foreground`
- **Secondary**: `text-muted-foreground`
- **Accent**: `text-primary` or `text-pink`

## Spacing Standards

### Padding
- **Cards**: `p-6` (standard), `p-4` (compact)
- **Sections**: `p-6 lg:p-8`
- **Buttons**: Built-in via component

### Margins
- **Section spacing**: `mb-8` or `mb-10`
- **Item spacing**: `gap-4` or `gap-6`
- **Vertical spacing**: `space-y-4` or `space-y-6`

## Typography

### Font Sizes
- **Page title**: `text-5xl font-bold`
- **Section title**: `text-xl font-bold`
- **Card title**: Use `CardTitle` component
- **Body text**: `text-sm` or `text-base`
- **Small text**: `text-xs`

### Font Weights
- **Bold**: `font-bold` (headings)
- **Semibold**: `font-semibold` (emphasis)
- **Medium**: `font-medium` (labels)
- **Regular**: default

## Layout Patterns

### Page Layout
```jsx
<div className="h-full overflow-auto bg-gradient-to-b from-background to-card/20">
  <div className="max-w-6xl mx-auto p-6 lg:p-8 space-y-8">
    {/* Content */}
  </div>
</div>
```

### Grid Layouts
- **Stats**: `grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4`
- **Holdings**: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4`
- **Main content**: `grid-cols-1 lg:grid-cols-12 gap-6`

## Icon Usage

### Icon Sizes
- **Header icons**: `size={28}` or `size={24}`
- **Button icons**: `size={16}` or `size={18}`
- **Status icons**: `size={14}` or `size={16}`
- **Avatar icons**: `size={18}` or `size={20}`

### Icon Colors
- **Primary**: `text-primary`
- **Accent**: `text-pink`
- **Status**: Match status color (emerald, yellow, red)
- **Muted**: `text-muted-foreground`

## Transitions & Animations

### Standard Transitions
- **Hover effects**: `transition-all` or `transition-colors`
- **Duration**: Default (150ms) or `duration-200`
- **Easing**: Default (ease)

### Hover States
```jsx
className="hover:bg-white/10 hover:border-primary/50 transition-all"
```

## Responsive Design

### Breakpoints
- **Mobile**: Default (no prefix)
- **Tablet**: `md:` (768px)
- **Desktop**: `lg:` (1024px)

### Common Patterns
- **Full width on mobile**: `w-full`
- **Grid adjustments**: `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`
- **Padding adjustments**: `p-6 lg:p-8`

## Pages Consistency Status

### ✅ Dashboard
- Consistent border radius (`rounded-xl`, `rounded-2xl`)
- Uses Card components
- Proper spacing and typography
- Status colors applied correctly

### ✅ Portfolio
- Consistent border radius (`rounded-xl`)
- Uses Card components
- Table styling consistent
- Search input uses `rounded-xl`

### ✅ AI Insights
- Consistent border radius (`rounded-xl`)
- Quick action buttons use `rounded-xl`
- Message styling consistent
- Input area properly styled

### ✅ Shariah Check
- Consistent border radius (`rounded-xl`)
- Uses Card components throughout
- Holding cards use `rounded-xl`
- Status colors applied correctly
- Compliance guidelines use Card components

## Best Practices

1. **Always use Card component** for major content sections
2. **Use `rounded-xl`** as default radius for interactive elements
3. **Apply consistent spacing** with `gap-4`, `gap-6`, `space-y-4`, `space-y-6`
4. **Use status colors** from the palette (emerald, yellow, red)
5. **Maintain responsive design** with `md:` and `lg:` prefixes
6. **Use gradient backgrounds** for primary actions: `bg-gradient-to-r from-primary to-pink`
7. **Apply hover states** consistently: `hover:bg-white/10 transition-all`
8. **Keep typography hierarchy** with proper font sizes and weights

## CSS Variables (from index.css)

```css
--radius: 1.75rem;           /* Main border radius */
--radius-sm: 1rem;           /* Small radius */
--radius-md: 1.25rem;        /* Medium radius */
--radius-lg: 1.5rem;         /* Large radius */

--primary: #FF6370;          /* Primary brand color */
--accent: #FEADF0;           /* Accent/pink color */
--halal: #4ADE80;            /* Halal status */
--doubtful: #FACC15;         /* Doubtful status */
--haram: #EF4444;            /* Haram status */
```

## Last Updated
May 3, 2026 - Full consistency audit and standardization completed
