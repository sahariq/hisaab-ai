# Pink Gradient Borders Implementation

## Overview
All borders across the HisaabAI application now use a pink gradient (from `#FF6370` to `#FEADF0`) for a cohesive, modern design.

## Implementation Details

### CSS Variables Added
```css
--gradient-border: linear-gradient(135deg, #FF6370 0%, #FEADF0 100%);
```

### New Utility Classes

#### `.card-gradient-border`
Applied to all card-like elements with gradient borders. Uses CSS mask technique for clean gradient borders.

```css
.card-gradient-border {
  position: relative;
  background: rgba(26, 13, 18, 0.75);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.card-gradient-border::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  background: linear-gradient(135deg, #FF6370 0%, #FEADF0 100%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
}
```

## Updated Components

### Card Component (`src/components/ui/card.tsx`)
- Now uses `.card-gradient-border` class
- All Card elements automatically have pink gradient borders
- Maintains rounded-xl border radius

### Dashboard (`src/Dashboard.jsx`)
- PSX Ticker: Updated to use gradient border
- All Card components: Automatic gradient borders

### Portfolio (`src/Portfolio.jsx`)
- Search input: Updated to use gradient border
- All Card components: Automatic gradient borders

### AI Insights (`src/AIInsights.jsx`)
- Quick Action buttons: Updated to use gradient border
- Chat messages: Updated to use gradient border
- Typing indicator: Updated to use gradient border

### Shariah Check (`src/ShariaCheck.jsx`)
- Holding cards: Updated to use gradient border
- Purification items: Updated to use gradient border
- Compliance guidelines: Updated to use gradient border
- All Card components: Automatic gradient borders

## Visual Effect

The gradient border creates a smooth transition from:
- **Start**: `#FF6370` (Primary Red/Pink)
- **End**: `#FEADF0` (Accent Light Pink)
- **Direction**: 135° (top-left to bottom-right)

This creates a sophisticated, modern look that ties the entire application together with the brand colors.

## Browser Compatibility

- ✅ Chrome/Edge (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Mobile browsers

The implementation uses standard CSS with `-webkit-` prefixes for maximum compatibility.

## Performance

- No additional DOM elements (uses `::before` pseudo-element)
- Minimal performance impact
- GPU-accelerated rendering
- No JavaScript required

## Future Enhancements

Potential variations:
- `.card-gradient-border-sm` - Smaller gradient border
- `.card-gradient-border-lg` - Larger gradient border
- `.card-gradient-border-hover` - Animated gradient on hover
- `.card-gradient-border-reverse` - Reversed gradient direction

## Last Updated
May 3, 2026 - Pink gradient borders implemented across all pages
