import { TargetAnnotation } from "../utils/annotationUtils";
import annotationsData from './annotations/instances_default.json';

// Dynamic imports for images
import DJI_0998_000002 from './images/DJI_0998_000002.jpg';
import DJI_0998_000006 from './images/DJI_0998_000006.jpg';
import DJI_0998_000035 from './images/DJI_0998_000035.jpg';
import DJI_0998_000055 from './images/DJI_0998_000055.jpg';
import DJI_0998_000124 from './images/DJI_0998_000124.jpg';
import DJI_0998_000125 from './images/DJI_0998_000125.jpg';
import DJI_0998_000139 from './images/DJI_0998_000139.jpg';
import DJI_0998_000144 from './images/DJI_0998_000144.jpg';
import DJI_0998_000308 from './images/DJI_0998_000308.jpg';
import DJI_0998_000312 from './images/DJI_0998_000312.jpg';
import DJI_0998_000334 from './images/DJI_0998_000334.jpg';
// Shark frames added from the sharkeye_training_data bucket
import lowConf_DJI_0031 from './images/DJI_0031_shark4_time0157_det2_avgConf48_bestConf43_len15ft6in.jpg';
import lowConf_DJI_0002 from './images/DJI_0002_shark4_time0215_det1_avgConf41_bestConf41_len6ft1in.jpg';
import highConf_DJI_0008 from './images/DJI_0008_shark1_time0359_det100_avgConf68_bestConf40_len18ft2in.jpg';
import highConf_DJI_0025 from './images/DJI_0025_shark1_time0311_det100_avgConf80_bestConf82_len25ft7in.jpg';
import std_2020_DJI_0475_frame96 from './images/all_data__yolo_image_format__2020__DJI_0475_Trim_2__frame96.jpg';
import std_2019_DJI_0382_frame996 from './images/all_data__yolo_image_format__2019__DJI_0382_Trim_1__frame996.jpg';
import std_2020_DJI_0377_frame84 from './images/all_data__yolo_image_format__2020__DJI_0377_Trim_3__frame84.jpg';

// Image mapping
const imageMap: Record<string, string> = {
  "DJI_0998_000002.jpg": DJI_0998_000002,
  "DJI_0998_000006.jpg": DJI_0998_000006,
  "DJI_0998_000035.jpg": DJI_0998_000035,
  "DJI_0998_000055.jpg": DJI_0998_000055,
  "DJI_0998_000124.jpg": DJI_0998_000124,
  "DJI_0998_000125.jpg": DJI_0998_000125,
  "DJI_0998_000139.jpg": DJI_0998_000139,
  "DJI_0998_000144.jpg": DJI_0998_000144,
  "DJI_0998_000308.jpg": DJI_0998_000308,
  "DJI_0998_000312.jpg": DJI_0998_000312,
  "DJI_0998_000334.jpg": DJI_0998_000334,
  "DJI_0031_shark4_time0157_det2_avgConf48_bestConf43_len15ft6in.jpg": lowConf_DJI_0031,
  "DJI_0002_shark4_time0215_det1_avgConf41_bestConf41_len6ft1in.jpg": lowConf_DJI_0002,
  "DJI_0008_shark1_time0359_det100_avgConf68_bestConf40_len18ft2in.jpg": highConf_DJI_0008,
  "DJI_0025_shark1_time0311_det100_avgConf80_bestConf82_len25ft7in.jpg": highConf_DJI_0025,
  "all_data__yolo_image_format__2020__DJI_0475_Trim_2__frame96.jpg": std_2020_DJI_0475_frame96,
  "all_data__yolo_image_format__2019__DJI_0382_Trim_1__frame996.jpg": std_2019_DJI_0382_frame996,
  "all_data__yolo_image_format__2020__DJI_0377_Trim_3__frame84.jpg": std_2020_DJI_0377_frame84,
};

export interface OceanImage {
  id: string;
  title: string;
  imagePath: string;
  difficulty: 'easy' | 'medium' | 'hard';
  targetAnnotations: TargetAnnotation[];
  description: string;
  originalWidth?: number;  // Store original width from COCO data
  originalHeight?: number; // Store original height from COCO data
}

// Map category IDs to human-readable labels
const categoryMap: Record<number, string> = {
  1: 'Great White Shark',
  2: 'Kelp',
  3: 'Swimmer',
  4: 'Surfer',
  5: 'Dolphin',
  6: 'Bat Ray',
  7: 'Bird',
  8: 'Boat',
  9: 'Seal',
  10: 'Kayaker'
};

// Convert COCO annotations to our app's format
const convertAnnotations = (imageId: number): TargetAnnotation[] => {
  const imageAnnotations = annotationsData.annotations.filter(ann => ann.image_id === imageId);
  
  return imageAnnotations.map(annotation => {
    // COCO format bbox is [x, y, width, height]
    // Convert to our format which uses two points [top-left, bottom-right]
    const [x, y, width, height] = annotation.bbox;
    
    return {
      id: `ann_${annotation.id}`,
      type: 'rectangle',
      coordinates: [
        { x, y }, // Top left corner
        { x: x + width, y: y + height } // Bottom right corner
      ],
      label: categoryMap[annotation.category_id] || `Category ${annotation.category_id}`
    };
  });
};

// Find original dimensions for an image from COCO data
const getImageDimensions = (imageId: number): { width: number, height: number } => {
  const imageData = annotationsData.images.find(img => img.id === imageId);
  return {
    width: imageData?.width || 2688, // Default width from COCO data
    height: imageData?.height || 1512 // Default height from COCO data
  };
};

// Generate a description based on annotations
const generateDescription = (annotations: TargetAnnotation[]): string => {
  return "Tap and drag to draw a bounding box.";
};

// Generate difficulty based on number of annotations
const generateDifficulty = (annotations: TargetAnnotation[]): 'easy' | 'medium' | 'hard' => {
  if (annotations.length <= 2) return 'easy';
  if (annotations.length <= 5) return 'medium';
  return 'hard';
};

// List of available images in our data/images folder
const availableImages = Object.keys(imageMap);

// Map filenames to their IDs in the COCO dataset
const filenameToIdMap: Record<string, number> = {};
annotationsData.images.forEach(image => {
  filenameToIdMap[image.file_name] = image.id;
});

// Generate ocean images from the local data
export const oceanImages: OceanImage[] = availableImages.map((filename) => {
  // Find the image ID in the COCO dataset
  const imageId = filenameToIdMap[filename] || 0;
  
  // Get annotations for this image
  const targetAnnotations = imageId ? convertAnnotations(imageId) : [];
  
  // Get original image dimensions from COCO dataset
  const dimensions = imageId ? getImageDimensions(imageId) : { width: 2688, height: 1512 };
  
  // Log dimensions and annotation info for debugging
  console.log(`Image ${filename} - Original dimensions: ${dimensions.width}x${dimensions.height}`);
  console.log(`Image ${filename} - Annotations count: ${targetAnnotations.length}`);
  
  return {
    id: `img_${filename.replace('.jpg', '')}`,
    title: `Ocean Image ${filename}`,
    imagePath: imageMap[filename],
    difficulty: generateDifficulty(targetAnnotations),
    targetAnnotations,
    description: generateDescription(targetAnnotations),
    originalWidth: dimensions.width,
    originalHeight: dimensions.height
  };
});

// Group images by difficulty
export const imagesByDifficulty = {
  easy: oceanImages.filter(img => img.difficulty === 'easy' && img.targetAnnotations.length > 0),
  medium: oceanImages.filter(img => img.difficulty === 'medium' && img.targetAnnotations.length > 0),
  hard: oceanImages.filter(img => img.difficulty === 'hard' && img.targetAnnotations.length > 0)
};

// Helper function to get random elements from an array (Fisher-Yates shuffle)
const getRandomElements = <T>(array: T[], count: number): T[] => {
  // Make a copy of the array to avoid modifying the original
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  // Return the specified number of elements
  return shuffled.slice(0, Math.min(count, array.length));
};

const difficultyOrder: Record<OceanImage['difficulty'], number> = { easy: 0, medium: 1, hard: 2 };

// Function to get a random set of images, shown in order of difficulty (easy → medium → hard)
export const getProgressiveImageSet = (imagesPerRound: number = 6): OceanImage[] => {
  // Only use images that have annotations
  const imagesWithAnnotations = oceanImages.filter(img => img.targetAnnotations.length > 0);

  // Pick randomly from the whole pool so every image has the same chance of appearing
  const selected = getRandomElements(imagesWithAnnotations, imagesPerRound);

  // The sort is stable, so images of the same difficulty stay in random order
  return selected.sort((a, b) => difficultyOrder[a.difficulty] - difficultyOrder[b.difficulty]);
};

// Utility function to get all unique labels from a set of images
export const getAllLabelsFromImageSet = (images: OceanImage[]): string[] => {
  const allLabels = new Set<string>();
  images.forEach(image => {
    image.targetAnnotations.forEach(annotation => {
      allLabels.add(annotation.label);
    });
  });
  return Array.from(allLabels).sort(); // Sort for consistent ordering
};

// Default fallback data in case the JSON loading fails
if (oceanImages.length === 0) {
  console.warn("No valid images found in the annotations data, using fallback data");
  
  oceanImages.push({
    "id": "ocean1",
    "title": "Coral Reef",
    "imagePath": "https://images.unsplash.com/photo-1518877593221-1f28583780b4?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1200&q=80",
    "difficulty": "easy",
    "targetAnnotations": [
      {
        "id": "u5l057b",
        "type": "rectangle",
        "coordinates": [
          {
            "x": 125.515625,
            "y": 105
          },
          {
            "x": 400.515625,
            "y": 406
          }
        ],
        "label": "Whale"
      }
    ],
    "description": "A majestic ocean scene. Can you annotate the marine life?",
    "originalWidth": 1200,
    "originalHeight": 800
  });
}
