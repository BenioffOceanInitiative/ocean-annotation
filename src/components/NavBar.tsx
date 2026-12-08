import React from 'react';
import { Button } from '@/components/ui/button';
import { Trophy, HelpCircle, ChevronDown, Check, PenTool, Zap } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { routes } from '../routes';

interface NavBarProps {
  pageType: 'annotation' | 'quickId';
  bestScore?: number;
  onResetScore?: () => void;
  setShowInstructions: (show: boolean) => void;
}

const NavBar: React.FC<NavBarProps> = ({ 
  pageType, 
  bestScore = 0, 
  onResetScore,
  setShowInstructions
}) => {
  // The games you can switch between from the title dropdown
  const games = [
    {
      type: 'annotation' as const,
      title: 'Ocean Annotation',
      description: 'Draw boxes around ocean life',
      route: routes.oceanAnnotation,
      Icon: PenTool,
    },
    {
      type: 'quickId' as const,
      title: 'Quick ID',
      description: 'Name what you see, fast',
      route: routes.quickId,
      Icon: Zap,
    },
  ];
  const currentGame = games.find(game => game.type === pageType) ?? games[0];
  
  return (
    <nav className="w-full mb-2" role="navigation" aria-label="Main navigation">
      <div className="flex justify-between items-center gap-2 px-0 sm:px-4 py-3">
        {/* Logo and Title Section */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <img 
            src="/lovable-uploads/c5bd120b-ed39-4828-9d92-541b6aef9cf9.png" 
            alt="Ocean Explorer Logo" 
            className="h-6 sm:h-8 w-auto flex-shrink-0" 
            loading="lazy" 
          />
          <div className="flex flex-col min-w-0">
            {/* The game title doubles as the game switcher */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="group flex items-center gap-1.5 -mx-2 px-2 py-1 rounded-lg text-left hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 data-[state=open]:bg-white/15 transition-colors"
                  aria-label={`Current game: ${currentGame.title}. Switch game`}
                >
                  <h1 className="text-base sm:text-xl lg:text-2xl font-bold text-white leading-tight">
                    {currentGame.title}
                  </h1>
                  <ChevronDown className="h-5 w-5 text-white/80 flex-shrink-0 transition-transform group-data-[state=open]:rotate-180" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64">
                <DropdownMenuLabel className="text-xs font-medium text-gray-500">
                  Choose a game
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {games.map(({ type, title, description, route, Icon }) => {
                  const isCurrent = type === pageType;
                  return (
                    <DropdownMenuItem
                      key={type}
                      className="flex items-center gap-3 py-2.5 cursor-pointer"
                      onSelect={() => {
                        if (!isCurrent) window.location.href = route;
                      }}
                    >
                      <Icon className="h-5 w-5 text-ocean-dark flex-shrink-0" />
                      <div className="flex flex-col flex-1 min-w-0">
                        <span className="font-semibold text-ocean-dark">{title}</span>
                        <span className="text-xs text-gray-500">{description}</span>
                      </div>
                      {isCurrent && <Check className="h-4 w-4 text-ocean-dark flex-shrink-0" />}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
            <span className="text-xs text-white/70 hidden sm:block">
              Ocean Explorer Challenge
            </span>
          </div>
        </div>
        
        {/* Score and Actions Section */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          {/* Score Display */}
          {bestScore > 0 && (
            <div className="bg-gradient-to-r from-amber-400 to-yellow-500 text-amber-900 px-3 rounded-lg text-sm font-bold flex items-center gap-1.5 shadow-md h-9">
              <Trophy className="h-4 w-4 text-amber-800" />
              <span className="hidden sm:inline">Best:</span>
              <span>{bestScore}</span>
            </div>
          )}
          
          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowInstructions(true)}
              className="bg-white/90 hover:bg-white text-ocean-dark border-0 font-medium transition-all duration-200 hover:scale-105 flex items-center gap-1.5 h-9 px-3"
              aria-label="Show game instructions"
            >
              <HelpCircle className="h-4 w-4" />
              <span className="hidden sm:inline">How to Play</span>
              <span className="hidden min-[400px]:inline sm:hidden">Help</span>
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default NavBar;
