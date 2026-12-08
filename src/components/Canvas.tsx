import React, { useEffect, useRef, useState } from 'react';
import { Annotation, AnnotationType, Coordinate, generateId, TargetAnnotation, labelColors } from '../utils/annotationUtils';
import { toast } from 'sonner';
import { Eye, EyeOff } from 'lucide-react';
import { useIsTouch, useIsAndroidTablet } from '../hooks/use-mobile';

interface CanvasProps {
  imageUrl: string;
  selectedTool: AnnotationType | null;
  currentLabel: string;
  onAnnotationComplete: (annotation: Annotation) => void;
  annotations: Annotation[];
  onAnnotationUpdate: (annotations: Annotation[]) => void;
  targetAnnotations?: TargetAnnotation[]; // New optional prop
  showGroundTruth?: boolean; // New prop to control ground truth visibility from parent
  onToggleGroundTruth?: () => void; // New prop to handle toggle from child
  originalWidth?: number; // Original image width from COCO dataset
  originalHeight?: number; // Original image height from COCO dataset
  disabled?: boolean; // New prop to disable drawing interactions
}

const Canvas: React.FC<CanvasProps> = ({
  imageUrl,
  selectedTool,
  currentLabel,
  onAnnotationComplete,
  annotations,
  onAnnotationUpdate,
  targetAnnotations = [], // Default to empty array
  showGroundTruth = false, // Default to not showing ground truth
  onToggleGroundTruth,
  originalWidth,
  originalHeight,
  disabled = false // Default to not disabled
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const prevImageUrlRef = useRef<string>(imageUrl); // Keep track of previous imageUrl
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentAnnotation, setCurrentAnnotation] = useState<Annotation | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [scale, setScale] = useState(1);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [localShowGroundTruth, setLocalShowGroundTruth] = useState(showGroundTruth);
  const [scaledTargetAnnotations, setScaledTargetAnnotations] = useState<TargetAnnotation[]>([]);
  const isTouch = useIsTouch();
  const isAndroidTablet = useIsAndroidTablet();
  
  // Add a ref to track touch events
  const touchStartRef = useRef<{x: number, y: number} | null>(null);
  const touchStartTimeRef = useRef<number>(0);

  // Store previous canvas size for rescaling
  const prevCanvasSizeRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });

  const [cursorStyle, setCursorStyle] = useState<'crosshair'>('crosshair');

  const LABEL_HEIGHT = 16;

  // Render at the screen's pixel density (capped) so small targets stay sharp
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

  // Magnifier shown next to the pointer to help spot and box small targets
  const LOUPE_SIZE = 150; // px
  const LOUPE_ZOOM = 3; // magnification relative to the displayed image
  const loupeRef = useRef<HTMLCanvasElement>(null);
  const [loupePos, setLoupePos] = useState<{ x: number; y: number } | null>(null);

  // Update local state when prop changes
  useEffect(() => {
    setLocalShowGroundTruth(showGroundTruth);
    
    // Force redraw when ground truth visibility changes
    if (isImageLoaded) {
      redrawCanvas();
    }
  }, [showGroundTruth, isImageLoaded]);

  // Colors for different annotation types
  const annotationColors = {
    rectangle: '#FF719A', // coral
  };

  // Scale display coordinates (from original image size to canvas size)
  const scaleToDisplay = (coordinates: Coordinate[]): Coordinate[] => {
    if (!originalWidth || !originalHeight || !canvasSize.width || !canvasSize.height) {
      return coordinates;
    }
    
    const scaleX = canvasSize.width / originalWidth;
    const scaleY = canvasSize.height / originalHeight;
    
    return coordinates.map(coord => ({
      x: Math.round(coord.x * scaleX),
      y: Math.round(coord.y * scaleY)
    }));
  };

  // Scale to scoring coordinates (from canvas size to original image size)
  const scaleToScoring = (coordinates: Coordinate[]): Coordinate[] => {
    if (!originalWidth || !originalHeight || !canvasSize.width || !canvasSize.height) {
      return coordinates;
    }
    
    const scaleX = originalWidth / canvasSize.width;
    const scaleY = originalHeight / canvasSize.height;
    
    return coordinates.map(coord => ({
      x: Math.round(coord.x * scaleX),
      y: Math.round(coord.y * scaleY)
    }));
  };

  // Scale target annotations when canvas size or target annotations change
  useEffect(() => {
    if (targetAnnotations.length > 0 && canvasSize.width > 0 && canvasSize.height > 0) {
      const scaled = targetAnnotations.map(annotation => ({
        ...annotation,
        coordinates: scaleToDisplay(annotation.coordinates)
      }));
      setScaledTargetAnnotations(scaled);
    } else {
      setScaledTargetAnnotations([]);
    }
  }, [targetAnnotations, canvasSize, originalWidth, originalHeight]);

  // Size the canvas so the whole image fits inside the container without cropping
  const fitToContainer = (img: HTMLImageElement) => {
    const container = containerRef.current;
    if (!container) return null;

    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    if (!containerWidth || !containerHeight || !img.width || !img.height) return null;

    // Use min so the image is fully visible in both directions
    const newScale = Math.min(containerWidth / img.width, containerHeight / img.height);
    return {
      width: Math.round(img.width * newScale),
      height: Math.round(img.height * newScale),
      scale: newScale
    };
  };

  // Load the image - only when imageUrl changes, not on every render
  useEffect(() => {
    // Only reload the image if the URL has actually changed
    if (imageUrl === prevImageUrlRef.current && isImageLoaded) {
      return;
    }
    
    setIsImageLoaded(false);
    prevImageUrlRef.current = imageUrl; // Update the ref with current URL
    
    // Reset local ground truth display when image changes
    setLocalShowGroundTruth(showGroundTruth);
    
    // Create a new image and set up loading
    const img = new Image();
    
    // Set up loading handlers before setting src
    img.onload = () => {
      const fitted = fitToContainer(img);
      if (!fitted) return;

      setCanvasSize({ width: fitted.width, height: fitted.height });
      setScale(fitted.scale);
      imageRef.current = img;
      setIsImageLoaded(true);
      
      // Draw the initial canvas immediately after image loads
      requestAnimationFrame(() => {
        redrawCanvas();
      });
    };
    
    img.onerror = () => {
      toast.error('Failed to load image');
      setIsImageLoaded(false);
    };

    // Set src after handlers are set up
    img.src = imageUrl;
    
    // Cleanup
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [imageUrl]);

  // Keep the canvas fitted to its container whenever the container changes size
  // (window resize, device rotation, or a layout change around it)
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !isImageLoaded) return;

    const handleResize = () => {
      if (!imageRef.current) return;
      const fitted = fitToContainer(imageRef.current);
      if (!fitted) return;

      // Annotations are stored in original image coordinates, so they only need
      // to be redrawn at the new size, never rescaled
      setCanvasSize(prev =>
        prev.width === fitted.width && prev.height === fitted.height
          ? prev
          : { width: fitted.width, height: fitted.height }
      );
      setScale(fitted.scale);
    };

    const observer = new ResizeObserver(handleResize);
    observer.observe(container);
    return () => observer.disconnect();
  }, [isImageLoaded]);

  // Update prevCanvasSizeRef when canvas size changes (e.g., on image load)
  useEffect(() => {
    prevCanvasSizeRef.current = { ...canvasSize };
  }, [canvasSize]);

  // Initial render of the image when isImageLoaded changes
  useEffect(() => {
    if (isImageLoaded && canvasRef.current && imageRef.current) {
      const canvas = canvasRef.current;
      canvas.width = Math.round(canvasSize.width * pixelRatio);
      canvas.height = Math.round(canvasSize.height * pixelRatio);
      redrawCanvas();
    }
  }, [isImageLoaded, canvasSize]);

  // Apply specific class to body when using canvas on Android tablet
  useEffect(() => {
    if (isAndroidTablet) {
      document.body.classList.add('canvas-active');
    }
    
    return () => {
      document.body.classList.remove('canvas-active');
    };
  }, [isAndroidTablet]);

  // Redraw the canvas with the image and all annotations
  const redrawCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    
    if (!canvas || !ctx || !imageRef.current) return;
    
    // Work in CSS pixels; the backing store is pixelRatio times larger
    const displayWidth = canvas.width / pixelRatio;
    const displayHeight = canvas.height / pixelRatio;
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    // Clear the canvas
    ctx.clearRect(0, 0, displayWidth, displayHeight);
    
    // Draw the image
    ctx.drawImage(
      imageRef.current,
      0,
      0,
      displayWidth,
      displayHeight
    );
    
    // Draw all completed annotations - make sure to scale them for display
    annotations.forEach(annotation => {
      // Annotations are stored in original image coordinates; scale them to the
      // current canvas size so they stay aligned when the canvas is resized
      drawAnnotation(ctx, {
        ...annotation,
        coordinates: scaleToDisplay(annotation.coordinates)
      });
    });
    
    // Draw the current annotation being created
    if (currentAnnotation) {
      drawAnnotation(ctx, currentAnnotation);
    }
    
    // Draw ground truth annotations if localShowGroundTruth is true
    // Use the direct prop value instead of local state for more reliable updates
    if (showGroundTruth) {
      scaledTargetAnnotations.forEach(target => {
        drawAnnotation(ctx, target, true);
      });
    }
  };

  // Function to check if a point is inside a rectangle
  const isPointInRect = (point: { x: number, y: number }, rect: { x: number, y: number, width: number, height: number }) => {
    return point.x >= rect.x && point.x <= rect.x + rect.width &&
           point.y >= rect.y && point.y <= rect.y + rect.height;
  };

  // Update mouse move logic - remove delete icon hover check
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { offsetX, offsetY } = getCanvasCoordinates(e);
    // Keep cursor as crosshair
    setCursorStyle('crosshair');
    // Follow the mouse with the magnifier. Touch screens also fire emulated
    // mouse events after a tap; ignore those so the magnifier does not get stuck
    if (Date.now() - touchStartTimeRef.current < 1000) return;
    setLoupePos(disabled ? null : { x: offsetX, y: offsetY });
  };

  // Draw the magnifier: a zoomed view of the source image around the pointer
  useEffect(() => {
    const loupe = loupeRef.current;
    const img = imageRef.current;
    if (!loupe || !img || !loupePos || !canvasSize.width) return;
    const ctx = loupe.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, 0, LOUPE_SIZE, LOUPE_SIZE);

    // Source region in image pixels, clipped to the image bounds
    const imagePerDisplayPx = img.width / canvasSize.width;
    const zoom = LOUPE_ZOOM;
    const half = LOUPE_SIZE / 2;
    const srcLeft = (loupePos.x - half / zoom) * imagePerDisplayPx;
    const srcTop = (loupePos.y - half / zoom) * imagePerDisplayPx;
    const srcSize = (LOUPE_SIZE / zoom) * imagePerDisplayPx;
    const clipLeft = Math.max(0, srcLeft);
    const clipTop = Math.max(0, srcTop);
    const clipRight = Math.min(img.width, srcLeft + srcSize);
    const clipBottom = Math.min(img.height, srcTop + srcSize);
    if (clipRight > clipLeft && clipBottom > clipTop) {
      const toLoupe = LOUPE_SIZE / srcSize;
      ctx.drawImage(
        img,
        clipLeft, clipTop, clipRight - clipLeft, clipBottom - clipTop,
        (clipLeft - srcLeft) * toLoupe, (clipTop - srcTop) * toLoupe,
        (clipRight - clipLeft) * toLoupe, (clipBottom - clipTop) * toLoupe
      );
    }

    // Box being drawn, in magnifier coordinates
    if (currentAnnotation && currentAnnotation.coordinates.length >= 2) {
      const [start, end] = currentAnnotation.coordinates;
      const mapX = (x: number) => (x - loupePos.x) * zoom + half;
      const mapY = (y: number) => (y - loupePos.y) * zoom + half;
      ctx.strokeStyle = currentAnnotation.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(
        mapX(Math.min(start.x, end.x)),
        mapY(Math.min(start.y, end.y)),
        Math.abs(end.x - start.x) * zoom,
        Math.abs(end.y - start.y) * zoom
      );
    }

    // Crosshair marking the exact pointer position
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(half - 10, half);
    ctx.lineTo(half + 10, half);
    ctx.moveTo(half, half - 10);
    ctx.lineTo(half, half + 10);
    ctx.stroke();
  }, [loupePos, currentAnnotation, canvasSize, isImageLoaded]);

  // Where to place the magnifier inside the container: above the pointer,
  // or below it when there is no room, and never outside the container
  const getLoupeStyle = (): React.CSSProperties => {
    const container = containerRef.current;
    if (!container || !loupePos) return { display: 'none' };
    const GAP = 28;
    const canvasLeft = (container.clientWidth - canvasSize.width) / 2;
    const canvasTop = (container.clientHeight - canvasSize.height) / 2;
    const pointerX = canvasLeft + loupePos.x;
    const pointerY = canvasTop + loupePos.y;
    const left = Math.max(0, Math.min(container.clientWidth - LOUPE_SIZE, pointerX - LOUPE_SIZE / 2));
    let top = pointerY - LOUPE_SIZE - GAP;
    if (top < 0) top = pointerY + GAP;
    return { left, top, width: LOUPE_SIZE, height: LOUPE_SIZE };
  };

  const handlePointerDown = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current || disabled) return;
    
    e.preventDefault(); // Prevent default browser behavior
    
    let offsetX: number, offsetY: number;
    
    // Handle touch event
    if ('touches' in e) {
      touchStartTimeRef.current = Date.now();
      const touch = e.touches[0];
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      
      offsetX = touch.clientX - rect.left;
      offsetY = touch.clientY - rect.top;
    } else {
      // Ignore the emulated mouse press that follows a touch
      if (Date.now() - touchStartTimeRef.current < 1000) return;
      // Handle mouse event
      const { offsetX: mouseX, offsetY: mouseY } = getCanvasCoordinates(e);
      offsetX = mouseX;
      offsetY = mouseY;
    }
    
    // Start drawing
    setIsDrawing(true);
    setLoupePos({ x: offsetX, y: offsetY });
    touchStartRef.current = { x: offsetX, y: offsetY };
    setCurrentAnnotation({
      id: Date.now().toString(),
      type: 'rectangle',
      coordinates: [{ x: offsetX, y: offsetY }],
      label: currentLabel || 'Unknown',
      color: labelColors[currentLabel] || annotationColors.rectangle,
      isComplete: false
    });
  };

  // Utility to normalize rectangle coordinates
  const getNormalizedRect = (start, end) => {
    const left = Math.min(start.x, end.x);
    const right = Math.max(start.x, end.x);
    const top = Math.min(start.y, end.y);
    const bottom = Math.max(start.y, end.y);
    return { left, right, top, bottom };
  };

  const drawAnnotation = (ctx: CanvasRenderingContext2D, annotation: Annotation | TargetAnnotation, isTarget = false) => {
    const { type, coordinates, label } = annotation;
    if (coordinates.length === 0) return;
    ctx.strokeStyle = isTarget ? 'rgba(0, 255, 0, 0.7)' : (annotation as Annotation).color;
    ctx.fillStyle = isTarget ? 'rgba(0, 255, 0, 0.2)' : `${(annotation as Annotation).color}20`;
    ctx.lineWidth = 2;
    ctx.setLineDash(isTarget ? [5, 5] : []);
    if (coordinates.length >= 2) {
      const [start, end] = coordinates;
      const { left, right, top, bottom } = getNormalizedRect(start, end);
      const width = right - left;
      const height = bottom - top;
      ctx.beginPath();
      ctx.rect(left, top, width, height);
      ctx.fill();
      ctx.stroke();
      
      // --- LABEL POSITIONING ---
      if ((annotation as Annotation).isComplete || isTarget) {
        ctx.font = '12px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 0.5;
        const labelWidth = ctx.measureText(label).width + 6;
        // Default: Top Left
        let labelX = left;
        let labelY = top - 5;
        // If label would be cut off at the top, move to bottom right
        if (labelY - LABEL_HEIGHT < 0) {
          labelX = right - labelWidth + 3;
          labelY = bottom + LABEL_HEIGHT - 5;
        }
        // Draw label background
        ctx.fillStyle = isTarget ? 'rgba(0, 255, 0, 0.7)' : (annotation as Annotation).color;
        ctx.fillRect(labelX - 3, labelY - 12, labelWidth, LABEL_HEIGHT);
        // Draw label text
        ctx.fillStyle = '#ffffff';
        ctx.fillText(label, labelX, labelY);
      }
    }
    ctx.setLineDash([]);
  };

  // Redraw canvas when annotations change
  useEffect(() => {
    if (isImageLoaded) {
      redrawCanvas();
    }
  }, [annotations, currentAnnotation, isImageLoaded, scaledTargetAnnotations, showGroundTruth]);

  // Utility: Get pointer position normalized to canvas coordinate system
  function getNormalizedPointerPosition(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>, canvas: HTMLCanvasElement) {
    let clientX, clientY;
    if ('touches' in e && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else if ('clientX' in e) {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  // Combined function to handle both mouse and touch move events
  const handlePointerMove = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !currentAnnotation) return;
    
    e.preventDefault(); // Prevent default browser behavior
    
    let offsetX: number, offsetY: number;
    
    // Handle touch event
    if ('touches' in e) {
      const touch = e.touches[0];
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      
      offsetX = touch.clientX - rect.left;
      offsetY = touch.clientY - rect.top;
    } else {
      // Handle mouse event
      const { offsetX: mouseX, offsetY: mouseY } = getCanvasCoordinates(e);
      offsetX = mouseX;
      offsetY = mouseY;
    }
    
    setLoupePos({ x: offsetX, y: offsetY });

    // For rectangle, we update the second coordinate (end point)
    const updatedAnnotation = { ...currentAnnotation };
    if (updatedAnnotation.coordinates.length === 1) {
      updatedAnnotation.coordinates.push({ x: offsetX, y: offsetY });
    } else {
      updatedAnnotation.coordinates[1] = { x: offsetX, y: offsetY };
    }
    setCurrentAnnotation(updatedAnnotation);
    
    redrawCanvas();
  };

  // Combined function to handle both mouse and touch end events
  const handlePointerUp = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !currentAnnotation || !touchStartRef.current) return;
    
    e.preventDefault(); // Prevent default browser behavior
    
    let endX: number, endY: number;
    
    // Handle touch event
    if ('changedTouches' in e) {
      // On touch there is no hover, so the magnifier goes away with the finger
      setLoupePos(null);
      touchStartTimeRef.current = Date.now();
      const touch = e.changedTouches[0];
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      
      endX = touch.clientX - rect.left;
      endY = touch.clientY - rect.top;
    } else {
      // Handle mouse event
      const { offsetX: mouseX, offsetY: mouseY } = getCanvasCoordinates(e);
      endX = mouseX;
      endY = mouseY;
    }
    
    // Calculate the distance moved
    const dx = endX - touchStartRef.current.x;
    const dy = endY - touchStartRef.current.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    // If the pointer didn't move enough, don't complete the annotation
    const MIN_DRAG_DISTANCE = 10; // Minimum distance in pixels
    if (distance < MIN_DRAG_DISTANCE) {
      setIsDrawing(false);
      setCurrentAnnotation(null);
      touchStartRef.current = null;
      return;
    }
    
    // Complete the rectangle
    const updatedAnnotation = { ...currentAnnotation, isComplete: true };
    
    // We need to keep the display coordinates for rendering
    const displayAnnotation = { ...updatedAnnotation };
    
    // Scale the annotation to original image coordinates for proper scoring
    const scoringCoordinates = scaleToScoring(updatedAnnotation.coordinates);
    const scoringAnnotation = {
      ...updatedAnnotation,
      coordinates: scoringCoordinates,
      // Add a reference to the display coordinates for future rendering
      _displayCoordinates: updatedAnnotation.coordinates
    };
    
    onAnnotationComplete(scoringAnnotation);
    
    setIsDrawing(false);
    setCurrentAnnotation(null);
    touchStartRef.current = null;
  };

  // Handle pointer cancel/leave events for touch devices
  const handlePointerCancel = () => {
    setLoupePos(null);
    if (isDrawing) {
      setIsDrawing(false);
      setCurrentAnnotation(null);
      touchStartRef.current = null;
    }
  };

  // Get canvas coordinates from mouse event
  const getCanvasCoordinates = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { offsetX: 0, offsetY: 0 };
    
    const rect = canvas.getBoundingClientRect();
    return {
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top
    };
  };

  return (
    <div 
      ref={containerRef} 
      className="flex items-center justify-center w-full h-full overflow-hidden relative"
      style={{ padding: 0 }}
    >
      {/* <div className="absolute top-2 right-2 z-10">
        <button 
          onClick={() => {
            // When the button is clicked, notify the parent component
            if (onToggleGroundTruth) onToggleGroundTruth();
            // No need to update local state here, it will be updated via the prop change
          }}
          className="bg-white/80 hover:bg-white rounded-full p-2 shadow-md"
          title={showGroundTruth ? "Hide Ground Truth" : "Show Ground Truth"}
        >
          {showGroundTruth ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
        </button>
      </div> */}
      
      {/* Preload hint for the current image */}
      <link rel="preload" as="image" href={imageUrl} />
      
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 m-auto rounded-xl shadow-lg cursor-crosshair touch-canvas ${isAndroidTablet ? 'android-tablet-canvas' : ''}`}
        width={Math.round(canvasSize.width * pixelRatio)}
        height={Math.round(canvasSize.height * pixelRatio)}
        style={{ 
          width: canvasSize.width,
          height: canvasSize.height,
          display: isImageLoaded ? 'block' : 'none',
          opacity: isImageLoaded ? 1 : 0,
          transition: 'opacity 0.2s ease-in-out',
          objectFit: 'fill',
          cursor: cursorStyle
        }}
        onMouseDown={handlePointerDown}
        onMouseMove={(e) => {
          handlePointerMove(e);
          handleMouseMove(e);
        }}
        onMouseUp={handlePointerUp}
        onMouseLeave={handlePointerCancel}
        onTouchStart={handlePointerDown}
        onTouchMove={handlePointerMove}
        onTouchEnd={handlePointerUp}
        onTouchCancel={handlePointerCancel}
      ></canvas>

      {/* Magnifier - never intercepts pointer events */}
      {loupePos && !disabled && isImageLoaded && (
        <canvas
          ref={loupeRef}
          aria-hidden="true"
          width={Math.round(LOUPE_SIZE * pixelRatio)}
          height={Math.round(LOUPE_SIZE * pixelRatio)}
          className="absolute rounded-full border-2 border-white shadow-xl pointer-events-none z-10"
          style={getLoupeStyle()}
        />
      )}
      
      {!isImageLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/90 rounded-xl">
          <div className="animate-pulse flex items-center">
            <div className="w-4 h-4 bg-ocean-medium rounded-full mr-2 animate-bounce"></div>
            Loading image...
          </div>
        </div>
      )}
    </div>
  );
};

export default Canvas;
