# Free-Move & Resize System Documentation

## Overview

The Free-Move & Resize System provides advanced drag-and-drop positioning and 8-point resizing capabilities for Hero section panels in the theme editor.

## Features

### 1. **8-Point Resize Handles**
- **4 Corner Handles**: Top-left, top-right, bottom-left, bottom-right
- **4 Edge Handles**: Top, right, bottom, left
- Bidirectional resizing from any handle
- Visual feedback with blue circular handles
- Hover scale animation for better UX

### 2. **Free-Move Positioning**
- Click and drag any panel to reposition
- Absolute coordinate tracking (x, y in pixels)
- Real-time position display showing dimensions
- Smooth drag experience with no lag

### 3. **Aspect Ratio Constraint**
- Hold **Shift** while resizing to maintain aspect ratio
- Works with all 8 resize handles
- Automatic calculation based on original dimensions

### 4. **Smart Snapping System**
- Snap to container edges (left, right, top, bottom)
- Snap to center (horizontal and vertical)
- Visual red guide lines appear when snapping
- Configurable snap threshold (default: 8px)
- Toggle snap on/off via control panel

### 5. **Visual Feedback**
- Selected element: Solid blue border with 5% blue tint
- Unselected elements: Dashed blue border (30% opacity)
- Position label showing element ID and dimensions
- Snap guide lines in red when aligned
- Instructions overlay at bottom of preview

### 6. **Cross-Section Drag (Planned)**
- Drag panels between sections
- Automatic re-parenting to new section
- Section detection during drag
- Coordinate system transformation

## Architecture

### Components

#### 1. **ResizeHandle.tsx**
Individual resize handle component with 8 position variants.

```typescript
type HandlePosition = 
  | 'top-left' | 'top' | 'top-right'
  | 'left' | 'right'
  | 'bottom-left' | 'bottom' | 'bottom-right';
```

#### 2. **ResizableElementOverlay.tsx**
Main overlay component managing drag/resize interactions for a single element.

**Key Features:**
- Drag state management
- Resize calculation from all 8 handles
- Snap-to-grid logic
- Aspect ratio constraint with Shift key
- Visual snap guides

#### 3. **IframeResizeOverlay.tsx**
Manager component that coordinates multiple resizable elements within the iframe preview.

**Responsibilities:**
- Sync overlay position with iframe
- Manage multiple element overlays
- Handle element selection
- Provide instructions overlay

#### 4. **FreeMoveControls.tsx**
Control panel UI for enabling/disabling free-move mode and configuring settings.

**Controls:**
- Free-Move Mode toggle
- Snap to Grid toggle
- Reset Position button
- Instructions display

### Data Structures

#### ElementPosition Interface
```typescript
interface ElementPosition {
  x: number;          // px from left
  y: number;          // px from top
  width: number;      // px
  height: number;     // px
  locked?: boolean;   // prevent accidental moves
  section?: string;   // parent section ID
}
```

#### HeroLayoutConfig Extension
```typescript
interface HeroLayoutConfig {
  // ... existing fields
  glassPanelPosition?: ElementPosition;
  carouselPosition?: ElementPosition;
  lcPanelPosition?: ElementPosition;
}
```

## Integration Guide

### Step 1: Add Free-Move State to PageSectionOrchestrator

```typescript
const [freeMoveEnabled, setFreeMoveEnabled] = useState(false);
const [snapEnabled, setSnapEnabled] = useState(true);
const [selectedResizeElement, setSelectedResizeElement] = useState<string | null>(null);
```

### Step 2: Import Components

```typescript
import { IframeResizeOverlay } from './IframeResizeOverlay';
import { FreeMoveControls } from './FreeMoveControls';
import { ElementPosition } from '@/types/theme';
```

### Step 3: Define Resizable Elements

```typescript
const resizableElements = useMemo(() => {
  if (!freeMoveEnabled || state.selectedSectionId !== 'home-hero') return [];
  
  return [
    {
      id: 'glass-panel',
      selector: '#start .surface-elevated',
      position: theme.heroLayout?.glassPanelPosition || {
        x: 100,
        y: 100,
        width: 800,
        height: 600,
      },
      onPositionChange: (pos: ElementPosition) => {
        updateTheme({
          ...theme,
          heroLayout: {
            ...theme.heroLayout,
            glassPanelPosition: pos,
          },
        });
      },
    },
    {
      id: 'carousel',
      selector: '#start .rounded-2xl.overflow-hidden',
      position: theme.heroLayout?.carouselPosition || {
        x: 200,
        y: 200,
        width: 400,
        height: 300,
      },
      onPositionChange: (pos: ElementPosition) => {
        updateTheme({
          ...theme,
          heroLayout: {
            ...theme.heroLayout,
            carouselPosition: pos,
          },
        });
      },
    },
  ];
}, [freeMoveEnabled, theme, updateTheme, state.selectedSectionId]);
```

### Step 4: Add FreeMoveControls to UI

Place in the PageSectionOrchestrator render, above the ContextualObjectEditor:

```tsx
{state.selectedSectionId === 'home-hero' && (
  <FreeMoveControls
    enabled={freeMoveEnabled}
    onToggle={setFreeMoveEnabled}
    snapEnabled={snapEnabled}
    onToggleSnap={setSnapEnabled}
    selectedElementId={selectedResizeElement}
    onResetPosition={() => {
      // Reset selected element to default position
    }}
  />
)}
```

### Step 5: Add IframeResizeOverlay

Add after the IframePreview component:

```tsx
<IframeResizeOverlay
  iframeRef={iframeRef}
  elements={resizableElements}
  selectedElementId={selectedResizeElement}
  onSelectElement={setSelectedResizeElement}
  enabled={freeMoveEnabled}
/>
```

### Step 6: Apply Positions to CSS

Update `oklchStyleResolver.ts` to inject position CSS variables:

```typescript
// Hero Layout absolute positioning
if (theme.heroLayout?.glassPanelPosition) {
  const pos = theme.heroLayout.glassPanelPosition;
  styles['--glass-panel-x'] = `${pos.x}px`;
  styles['--glass-panel-y'] = `${pos.y}px`;
  styles['--glass-panel-width'] = `${pos.width}px`;
  styles['--glass-panel-height'] = `${pos.height}px`;
}
```

### Step 7: Update Component CSS

Modify Hero component CSS to use absolute positioning when in free-move mode:

```css
.surface-elevated {
  position: var(--glass-panel-position-mode, relative);
  left: var(--glass-panel-x, auto);
  top: var(--glass-panel-y, auto);
  width: var(--glass-panel-width, auto);
  height: var(--glass-panel-height, auto);
}
```

## Usage Instructions

### For Users

1. **Enable Free-Move Mode**
   - Navigate to Home → Hero Section
   - Toggle "Free-Move Mode" switch in control panel

2. **Move a Panel**
   - Click on any panel to select it
   - Drag to reposition
   - Red guide lines appear when aligned with edges/center

3. **Resize a Panel**
   - Select a panel
   - Drag any of the 8 blue handles
   - Hold Shift to maintain aspect ratio

4. **Snap to Grid**
   - Toggle "Snap to Grid" for alignment assistance
   - Panels snap to edges and center within 8px

5. **Reset Position**
   - Select a panel
   - Click "Reset Position" to restore defaults

## Technical Considerations

### Performance
- Overlay syncs position with iframe using ResizeObserver
- Drag operations use requestAnimationFrame for smooth rendering
- Minimal re-renders with proper React memoization

### Responsive Design
- Positions stored in absolute pixels
- Future: Convert to percentage-based for mobile views
- Consider viewport-relative units (vw, vh) for scaling

### Cross-Section Drag (Future)
- Detect section boundaries during drag
- Transform coordinates between section coordinate systems
- Update parent section reference in ElementPosition
- Trigger re-render in target section

### State Persistence
- Positions saved in theme.heroLayout
- Exported with theme presets
- Included in theme manifest JSON

## Limitations & Future Enhancements

### Current Limitations
1. Only works in Hero section (by design for initial implementation)
2. Absolute positioning may not be responsive on mobile
3. Cross-section drag not yet implemented
4. No undo/redo for position changes

### Planned Enhancements
1. **Multi-select**: Select and move multiple panels together
2. **Alignment tools**: Distribute evenly, align edges, etc.
3. **Keyboard controls**: Arrow keys for precise positioning
4. **Grid overlay**: Visual grid for better alignment
5. **Rulers**: Pixel rulers on edges for measurement
6. **Z-index control**: Layer ordering for overlapping panels
7. **Responsive breakpoints**: Different positions for mobile/tablet/desktop

## Troubleshooting

### Overlay not appearing
- Check that `freeMoveEnabled` is true
- Verify iframe has loaded completely
- Ensure elements exist in DOM with correct selectors

### Handles not responding
- Check that element is selected
- Verify `position.locked` is not true
- Ensure mouse events aren't blocked by other overlays

### Snap guides not showing
- Toggle "Snap to Grid" on
- Check snap threshold setting
- Verify containerBounds is calculated correctly

### Position not persisting
- Ensure `onPositionChange` callback is wired up
- Check that `updateTheme` is called with new position
- Verify theme context is saving changes

## API Reference

### ResizeHandle Props
```typescript
interface ResizeHandleProps {
  position: HandlePosition;
  onMouseDown: (e: React.MouseEvent, position: HandlePosition) => void;
}
```

### ResizableElementOverlay Props
```typescript
interface ResizableElementOverlayProps {
  elementId: string;
  position: ElementPosition;
  isSelected: boolean;
  onPositionChange: (position: ElementPosition) => void;
  onSelect: () => void;
  snapThreshold?: number;
  containerBounds?: DOMRect;
}
```

### IframeResizeOverlay Props
```typescript
interface IframeResizeOverlayProps {
  iframeRef: React.RefObject<HTMLIFrameElement>;
  elements: ResizableElement[];
  selectedElementId?: string;
  onSelectElement: (id: string) => void;
  enabled: boolean;
}
```

### FreeMoveControls Props
```typescript
interface FreeMoveControlsProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  snapEnabled: boolean;
  onToggleSnap: (enabled: boolean) => void;
  selectedElementId?: string;
  onResetPosition?: () => void;
}
```
