import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { useIsTablet } from '@/hooks/use-mobile';
import { CheckCircle, Fish, RefreshCcw, Trophy, Zap, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import BubbleBackground from '../components/BubbleBackground';
import Canvas from '../components/Canvas';
import Instructions from '../components/Instructions';
import NavBar from '../components/NavBar';
import ScoreBoard from '../components/ScoreBoard';
import Timer from '../components/Timer';
import { OceanImage, getProgressiveImageSet, getAllLabelsFromImageSet } from '../data/oceanImages';
import { routes } from '../routes';
import { Annotation, AnnotationType, calculateScore, labelColors } from '../utils/annotationUtils';

const OceanAnnotationGamePage = () => {
  const isTablet = useIsTablet();

  const [showInstructions, setShowInstructions] = useState(() => {
    return localStorage.getItem('hasSeenInstructions') !== 'true';
  });
  const [hasSeenInstructions, setHasSeenInstructions] = useState(() => {
    return localStorage.getItem('hasSeenInstructions') === 'true';
  });
  const [selectedTool, setSelectedTool] = useState<AnnotationType>('rectangle');
  const [currentLabel, setCurrentLabel] = useState('Whale');
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [selectedImage, setSelectedImage] = useState<OceanImage | null>(null);
  const [timeBonus, setTimeBonus] = useState(15);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [imageSubmitted, setImageSubmitted] = useState(false);
  const [availableLabels, setAvailableLabels] = useState<string[]>(['Whale', 'Fish']);
  const [showGroundTruth, setShowGroundTruth] = useState(false);
  const [currentImages, setCurrentImages] = useState<OceanImage[]>([]);
  const [cumulativeScore, setCumulativeScore] = useState(0);
  const [showCompletionDialog, setShowCompletionDialog] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [annotatedImages, setAnnotatedImages] = useState<Set<string>>(new Set());
  // New state for tracking best score
  const [bestScore, setBestScore] = useState<number>(() => {
    const storedBestScore = localStorage.getItem('oceanAnnotationBestScore');
    return storedBestScore ? parseInt(storedBestScore, 10) : 0;
  });
  // Modified: Always start as false on page refresh
  const [hasShownFirstAnnotationTip, setHasShownFirstAnnotationTip] = useState<boolean>(false);
  // Track if user has started annotating
  const [hasStartedAnnotating, setHasStartedAnnotating] = useState(false);
  // Track timer reset key to force timer component to reset
  const [timerResetKey, setTimerResetKey] = useState(0);
  // Track if the game has started
  const [gameStarted, setGameStarted] = useState(false);

  const TIMER_DURATION = 30; // 1 minute in seconds

  // Pick a fresh random set of images and set available labels from the entire set
  const loadNewImageSet = () => {
    // Get a random set of images, ensuring they all have annotations
    const imageSet = getProgressiveImageSet();
    const validImages = imageSet.filter(img => img.targetAnnotations.length > 0);
    setCurrentImages(validImages);

    // Set available labels from all images in the current set
    if (validImages.length > 0) {
      const allLabels = getAllLabelsFromImageSet(validImages);
      setAvailableLabels(allLabels);
      
      // Set default current label to the first available label
      if (allLabels.length > 0) {
        setCurrentLabel(allLabels[0]);
      }
    }

    // Start on the first image of the new set
    setSelectedImage(validImages.length > 0 ? validImages[0] : null);
  };

  // Load the initial images
  useEffect(() => {
    loadNewImageSet();
  }, []);

  useEffect(() => {
    if (!selectedImage) return;

    setAnnotations([]);
    setImageSubmitted(false);
    setTimeBonus(25); // Set initial time bonus to a lower value
    setIsTimerRunning(true);
    setHasStartedAnnotating(false);
  }, [selectedImage, showInstructions]);

  // Check if all images have been annotated
  useEffect(() => {
    if (currentImages.length > 0 && annotatedImages.size >= currentImages.length) {
      // Add a delay before showing the completion dialog (2 seconds)
      setTimeout(() => {
        setShowCompletionDialog(true);
        setIsTimerRunning(false); // Stop the timer when game is complete

        // Update best score if current cumulative score is higher
        if (cumulativeScore > bestScore) {
          setBestScore(cumulativeScore);
          localStorage.setItem('oceanAnnotationBestScore', cumulativeScore.toString());
        }
      }, 2000);
    }
  }, [annotatedImages, currentImages, cumulativeScore, bestScore]);

  const handleClearAnnotations = () => {
    setAnnotations([]);
    // toast('All annotations cleared'); // Commented out
  };

  const handleAnnotationComplete = (annotation: Annotation) => {
    const newAnnotations = [...annotations, annotation];
    setAnnotations(newAnnotations);

    // No longer start timer on first annotation

    // Show first annotation tip if it's the first annotation for this session
    if (newAnnotations.length === 1 && !hasShownFirstAnnotationTip) {
      // Use a timeout to show the tip after the annotation is complete
      // setTimeout(() => {
      //   toast.info(
      //     <div className="border border-blue-100 rounded-lg bg-blue-50/50 p-4">
      //       <h3 className="text-lg font-semibold text-ocean-medium mb-3">Precision Matters!</h3>
      //       <AnnotationScoreVisual className="mb-2" />
      //       <p className="text-sm tablet-text-base text-blue-700 mt-3">
      //         Draw tight boundaries around objects to maximize your score, but remember to complete all your annotations before time runs out!
      //       </p>
      //     </div>,
      //     {
      //       duration: 6000,
      //       position: 'top-center',
      //       style: {
      //         width: '500px',
      //         maxWidth: '90vw',
      //         margin: '0 auto'
      //       }
      //     }
      //   );

      //   // Mark that we've shown the tip for this session only
      //   setHasShownFirstAnnotationTip(true);
      //   // Removed localStorage save
      // }, 500);
    }
  };

  const handleLabelChange = (label: string) => {
    setCurrentLabel(label);
  };

  const handleImageSelect = (image: OceanImage) => {
    if (image.id !== selectedImage?.id) {
      setSelectedImage(image);
      setAnnotations([]);
      setIsTimerRunning(false);
    }
  };

  const handleTimeUp = () => {
    setIsTimerRunning(false);
    handleSubmit();
    // Show completion dialog when timer runs out
    setShowCompletionDialog(true);

    // Update best score if current cumulative score is higher
    if (cumulativeScore > bestScore) {
      setBestScore(cumulativeScore);
      localStorage.setItem('oceanAnnotationBestScore', cumulativeScore.toString());
    }
  };

  // Calculate time bonus as a percentage of remaining time
  const handleTimerUpdate = (timeLeft: number) => {
    // Calculate bonus as a percentage of time left, capped at 25 points
    const maxBonus = 25;
    const calculatedBonus = Math.floor((timeLeft / TIMER_DURATION) * maxBonus);
    setTimeBonus(calculatedBonus);
  };

  const handleSubmit = () => {
    if (!selectedImage) return;

    // Pause the timer when submitting
    setIsTimerRunning(false);
    console.log("Submit clicked, timer paused");

    setImageSubmitted(true);
    setShowGroundTruth(true);

    // Mark this image as annotated
    if (selectedImage.id) {
      setAnnotatedImages(prev => new Set([...prev, selectedImage.id]));
    }

    // Skip feedback if there are no annotations or only one target
    if (annotations.length === 0 || selectedImage.targetAnnotations.length <= 1) {
      return;
    }

    // More accurate scoring - match each target annotation with user annotations
    // and verify not just labels but also positions
    let allTargetsFound = true;
    let foundCount = 0;
    let totalTargets = selectedImage.targetAnnotations.length;

    // Check each target annotation
    for (const targetAnnotation of selectedImage.targetAnnotations) {
      // Find any user annotation that matches this target
      let foundMatch = false;

      for (const userAnnotation of annotations) {
        // Check if label matches first
        if (userAnnotation.label === targetAnnotation.label) {
          // Check if the positions overlap with reasonable accuracy
          const score = calculateScore(userAnnotation, targetAnnotation);
          console.log(`Checking match for ${targetAnnotation.label}: Score ${score}`);
          // Consider a match if score is above threshold (1%)
          if (score >= 1) {
            foundMatch = true;
            foundCount++;
            break;
          }
        }
      }

      if (!foundMatch) {
        allTargetsFound = false;
      }
    }

    // Show appropriate feedback only for images with multiple targets
    if (totalTargets > 1) {
      if (allTargetsFound) {
        // toast.success('Great job! You found all the targets!'); // Commented out
      } else if (foundCount > 0) {
        // If user found some but not all targets
        const missedCount = totalTargets - foundCount;
        // toast.error(`You found ${foundCount} target${foundCount > 1 ? 's' : ''}, but missed ${missedCount} target${missedCount > 1 ? 's' : ''}!`); // Commented out
      } else {
        // If user found none of the targets
        // toast.error(`You missed all ${totalTargets} targets!`); // Commented out
      }
    }
  };

  const handleScoreUpdate = (score: number) => {
    setFinalScore(score);
    setCumulativeScore(prevScore => prevScore + score);
  };

  const handlePlayAgain = () => {
    // Reset all game state
    setImageSubmitted(false);
    setAnnotations([]);
    setTimeBonus(25); // Reset to a lower initial time bonus
    setShowGroundTruth(false);
    setShowCompletionDialog(false);
    // Reset cumulative score and annotated images when trying again
    setCumulativeScore(0);
    setAnnotatedImages(new Set());
    // Pick a new random set of images and select the first one
    loadNewImageSet();
    // Reset timer state but don't start it yet - wait for Start Game
    setIsTimerRunning(false);
    setHasStartedAnnotating(false);
    setGameStarted(false);
    // Increment timer key to force timer component to reset
    setTimerResetKey(prev => prev + 1);
  };

  const handleNewImage = () => {
    if (!selectedImage) return;

    const currentIndex = currentImages.findIndex(img => img.id === selectedImage.id);
    const nextIndex = (currentIndex + 1) % currentImages.length;

    // If this is the last image and all have been annotated, don't allow selecting a new one
    if (currentIndex === currentImages.length - 1 && annotatedImages.size >= currentImages.length) {
      // toast.info("You've completed all images!"); // Commented out
      return;
    }

    setSelectedImage(currentImages[nextIndex]);
    setAnnotations([]);
    setShowGroundTruth(false);
    // Start the timer again when moving to the next image
    setIsTimerRunning(true);
  };

  const handleGoToQuickIDGame = () => {
    window.location.href = routes.quickId;
  };

  // Determine if we've reached the last image
  const isLastImage = selectedImage &&
    currentImages.findIndex(img => img.id === selectedImage.id) === currentImages.length - 1;
  const allImagesAnnotated = currentImages.length > 0 &&
    annotatedImages.size >= currentImages.length;

  // Add a console log to debug timer state changes
  useEffect(() => {
    console.log("Timer running state changed:", isTimerRunning);
  }, [isTimerRunning]);

  return (
    <div className="game-page bg-ocean-gradient relative">
      <div className="container mx-auto px-4 pt-2 relative z-50">
        <NavBar
          pageType="annotation"
          bestScore={bestScore}
          setShowInstructions={setShowInstructions}
        />
      </div>

      <BubbleBackground bubbleCount={30} />

      <div className="container mx-auto pb-4 px-4 relative z-10 game-fill">

        {/* Instructions Dialog */}
        <Dialog
          open={showInstructions}
          onOpenChange={(open) => {
            if (!open) {
              console.log("Closing instructions");
              setShowInstructions(false);
              setHasSeenInstructions(true);
              localStorage.setItem('hasSeenInstructions', 'true');
              // Don't start timer when closing instructions - wait for Start Game
              setIsTimerRunning(false);
            }
          }}
        >
          <DialogContent className="bg-white max-w-lg w-full shadow-xl">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold text-ocean-dark">
                Ocean Annotation
              </DialogTitle>
              <DialogDescription className="text-gray-700">
                Learn how to play the annotation challenge
              </DialogDescription>
            </DialogHeader>

            <div className="bg-blue-50 p-4 rounded-lg">
              <ul className="list-disc pl-5 text-gray-700 space-y-2">
                <li>Draw boxes around ocean creatures in each image</li>
                <li>Choose the correct label for each creature</li>
                <li>Submit before time runs out</li>
                <li>Faster and more accurate = higher score!</li>
              </ul>
            </div>

            <DialogFooter>
              <Button
                className="w-full bg-ocean-dark hover:bg-ocean-darker text-white"
                onClick={() => {
                  console.log("Closing instructions");
                  setShowInstructions(false);
                  setHasSeenInstructions(true);
                  localStorage.setItem('hasSeenInstructions', 'true');
                  // Don't start timer when closing instructions - wait for Start Game
                  setIsTimerRunning(false);
                }}
              >
                Let's Play!
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Start Game screen */}
        {!gameStarted && !showInstructions && (
          <div className="flex justify-center">
            <div className="w-full max-w-4xl relative min-h-[300px] sm:aspect-[16/9] sm:max-h-[calc(100dvh-140px)] bg-white rounded-xl shadow-lg flex items-center justify-center">
              <div className="flex items-center justify-center h-full">
                <div className="p-8 text-center">
                  <Fish className="h-16 w-16 text-ocean-dark mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-ocean-dark mb-4">
                    Dive Into Ocean Annotation!
                  </h2>
                  <p className="text-gray-700 mb-6">
                    Draw boxes around ocean creatures as quickly and accurately as possible!
                  </p>
                  <Button
                    className="bg-ocean-dark hover:bg-ocean-darker text-white text-lg px-8 py-6 h-auto"
                    onClick={() => {
                      setGameStarted(true);
                      setIsTimerRunning(true);
                    }}
                  >
                    Start Game
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main annotation UI, only show if gameStarted */}
        {gameStarted && (
          <div className="flex justify-center game-fill">
            <div className="w-full max-w-[1400px] mx-auto gap-4 game-fill">
              <div className="bg-white rounded-xl p-3 shadow-md shrink-0">
                <Timer
                  key={timerResetKey}
                  duration={TIMER_DURATION}
                  onTimeUp={handleTimeUp}
                  isRunning={isTimerRunning && !showInstructions}
                  onTimerUpdate={handleTimerUpdate}
                />
              </div>

              <div className="game-row">
                <div className="game-stage">
                  {selectedImage ? (
                    <Canvas
                      imageUrl={selectedImage.imagePath}
                      selectedTool={selectedTool}
                      currentLabel={currentLabel}
                      onAnnotationComplete={handleAnnotationComplete}
                      annotations={annotations}
                      onAnnotationUpdate={setAnnotations}
                      targetAnnotations={selectedImage.targetAnnotations}
                      showGroundTruth={showGroundTruth}
                      onToggleGroundTruth={() => setShowGroundTruth(!showGroundTruth)}
                      originalWidth={selectedImage.originalWidth}
                      originalHeight={selectedImage.originalHeight}
                      disabled={imageSubmitted}
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <p>Please select an image</p>
                    </div>
                  )}
                </div>

                <div className="game-panel bg-white rounded-xl p-4 shadow-md flex flex-col justify-between">
                  {/* Annotation Tools or ScoreBoard */}
                  {!imageSubmitted && selectedImage ? (
                    <div className="flex flex-col gap-3">
                      <p className="text-sm text-gray-700 text-center">
                        Drag to draw boxes around objects in the image. <br />
                      </p>
                      <div className="flex flex-col gap-3">
                        <div className="grid grid-cols-2 sm:grid-cols-4 min-[900px]:grid-cols-2 gap-2">
                          {availableLabels.map((label) => {
                            const isSelected = currentLabel === label;
                            const color = labelColors[label] || '#FF719A';
                            return (
                              <Button
                                key={label}
                                variant="outline"
                                onClick={() => handleLabelChange(label)}
                                aria-pressed={isSelected}
                                className="h-auto min-h-[44px] w-full px-2 py-1.5 text-sm leading-tight whitespace-normal justify-start gap-2 border-2"
                                style={isSelected ? {
                                  borderColor: color,
                                  backgroundColor: `${color}1f`,
                                  color: '#1e293b',
                                  fontWeight: 600
                                } : undefined}
                              >
                                <span
                                  className="h-3 w-3 rounded-full flex-shrink-0"
                                  style={{ backgroundColor: color }}
                                />
                                <span className="text-left">{label}</span>
                              </Button>
                            );
                          })}
                        </div>

                        <Button
                          variant="outline"
                          onClick={handleClearAnnotations}
                          className="min-h-[44px] text-gray-500 hover:text-red-500 flex items-center gap-2"
                        >
                          <Trash2 className="h-4 w-4" />
                          Clear All
                        </Button>
                      </div>
                      <p className="text-sm text-gray-700 text-center">
                        Make sure to select the correct type.
                      </p>
                    </div>
                  ) : (
                    <div className="flex justify-center">
                      <ScoreBoard
                        userAnnotations={annotations}
                        targetAnnotations={selectedImage?.targetAnnotations || []}
                        timeBonus={timeBonus}
                        isComplete={imageSubmitted}
                        cumulativeScore={cumulativeScore}
                        onScoreChange={handleScoreUpdate}
                      />
                    </div>
                  )}
                  
                  {/* Submit/Next/Replay Buttons */}
                  <div className="flex flex-col gap-2 mt-4">
                    {!imageSubmitted ? (
                      <Button
                        onClick={handleSubmit}
                        className="btn-coral flex items-center gap-1 justify-center"
                        disabled={!selectedImage || annotations.length === 0}
                      >
                        <CheckCircle className="h-4 w-4" /> Submit
                      </Button>
                    ) : (
                      <>
                        <Button
                          onClick={handleNewImage}
                          className="btn-coral flex items-center gap-1 justify-center"
                          disabled={isLastImage && allImagesAnnotated}
                        >
                          <Fish className="h-4 w-4" />
                          {isLastImage && allImagesAnnotated ? 'All Images Complete!' : 'Next Image'}
                        </Button>
                        {isLastImage && allImagesAnnotated && (
                          <Button
                            onClick={handlePlayAgain}
                            className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white flex items-center gap-1 justify-center"
                          >
                            <RefreshCcw className="h-4 w-4" /> Replay
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Game Completion Dialog */}
      <Dialog
        open={showCompletionDialog}
        onOpenChange={(open) => {
          setShowCompletionDialog(open);
        }}
      >
        <DialogContent
          onInteractOutside={(e) => {
            e.preventDefault();
          }}
          className="bg-gradient-to-b from-blue-50 to-white border-blue-200 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl text-center flex items-center justify-center gap-2">
              <Trophy className="text-yellow-500 h-6 w-6" />
              Game Complete!
            </DialogTitle>
            <DialogDescription className="text-center text-gray-700 mt-2">
              You've completed the ocean annotation challenge!
            </DialogDescription>
          </DialogHeader>

          <div className="py-4 flex flex-col items-center">
            <div className="bg-ocean-gradient p-6 rounded-lg shadow-inner w-full mb-4">
              <div className="text-center">
                <div className="text-white/80 mb-1">Your score</div>
                <div className="text-4xl font-bold text-white mb-2">{cumulativeScore}</div>
                <div className="text-white/80 text-sm">Total points earned</div>
              </div>
            </div>

            {/* Best score display */}
            {bestScore > 0 && (
              <div className="bg-yellow-100 p-3 rounded-lg mb-4 w-full">
                <div className="text-center">
                  <div className="text-yellow-800 font-medium mb-1 flex items-center justify-center gap-1">
                    <Trophy className="h-4 w-4 text-yellow-600" /> Best Score
                  </div>
                  <div className="text-2xl font-bold text-yellow-700">{bestScore}</div>
                </div>
              </div>
            )}

            {cumulativeScore >= 100 ? (
              <p className="text-green-600 font-medium">Amazing job! You're an annotation expert!</p>
            ) : cumulativeScore >= 70 ? (
              <p className="text-blue-600 font-medium">Good work! Keep practicing to improve!</p>
            ) : (
              <p className="text-amber-600 font-medium">Nice try! Practice makes perfect!</p>
            )}
          </div>

          <DialogFooter className="flex flex-col gap-2 sm:flex-row">
            <Button
              className="w-full sm:w-auto"
              variant="outline"
              onClick={handlePlayAgain}
            >
              <RefreshCcw className="h-4 w-4 mr-2" /> Try Again
            </Button>
            <Button
              className="w-full sm:w-auto bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white"
              onClick={handleGoToQuickIDGame}
            >
              <Zap className="h-4 w-4 mr-2" /> Try Quick ID
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OceanAnnotationGamePage;
