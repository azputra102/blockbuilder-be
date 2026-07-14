// components/layout/Header.tsx
"use client"

import { useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Search, Plus, ArrowLeft, User, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/hooks/useAuth"
import { ChainageModeToggle, ChainageMode } from "@/components/block/ChainageModeToggle"
import { CrewDropdown } from "@/components/block/CrewDropdown"
import { Crew } from "@/types/crew"

interface HeaderProps {
  // State management
  variant?: "empty" | "list" | "detail"
  
  // Navigation items
  navigationItems?: Array<{
    label: string
    icon?: React.ReactNode
    isActive?: boolean
    onClick?: () => void
  }>
  
  showSearch?: boolean
  searchPlaceholder?: string
  searchValue?: string
  onSearchChange?: (value: string) => void
  
  // Detail view props
  detailTitle?: string
  detailSubtitle?: string
  detailImage?: string
  onBack?: () => void
  
  // Block detail view controls
  viewMode?: 'normal' | 'overview'
  onViewModeChange?: (mode: 'normal' | 'overview') => void
  chainageMode?: ChainageMode
  onChainageModeChange?: (mode: ChainageMode) => void
  crews?: Crew[]
  onCrewClick?: (crew: Crew) => void
  taskListComponent?: React.ReactNode
  
  // Actions
  primaryAction?: {
    label: string
    icon?: React.ReactNode
    onClick: () => void
  }
  
  // Customization
  className?: string
}

// User Avatar Component - moved outside to prevent re-creation
const UserAvatar = ({ onLogout }: { onLogout: () => void }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button
        variant="ghost"
        className="w-8 h-8 bg-zinc-600 rounded-full flex items-center justify-center hover:bg-zinc-500 transition-colors
                  2k:w-10 2k:h-10
                  3k:w-12 3k:h-12
                  4k:w-20 4k:h-20"
      >
        <User className="w-4 h-4 text-white
                        2k:w-5 2k:h-5
                        3k:w-6 3k:h-6
                        4k:w-10 4k:h-10" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent 
      align="end" 
      className="w-48 bg-zinc-800 border-zinc-700 text-white
                2k:w-56 2k:text-lg
                3k:w-64 3k:text-xl
                4k:w-72 4k:text-2xl"
    >
      <DropdownMenuItem 
        onClick={onLogout}
        className="cursor-pointer hover:bg-zinc-700 focus:bg-zinc-700 text-white
                  2k:py-3 2k:px-4
                  3k:py-4 3k:px-5
                  4k:py-5 4k:px-6"
      >
        <LogOut className="w-4 h-4 mr-3
                        2k:w-5 2k:h-5 2k:mr-4
                        3k:w-6 3k:h-6 3k:mr-5
                        4k:w-10 4k:h-10 4k:mr-6" />
        Logout
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
)

export function Header({
  variant = "empty",
  navigationItems = [],
  showSearch = false,
  searchPlaceholder = "Search...",
  searchValue = "",
  onSearchChange,
  detailTitle,
  detailSubtitle,
  detailImage,
  onBack,
  primaryAction,
  viewMode,
  onViewModeChange,
  chainageMode,
  onChainageModeChange,
  crews = [],
  onCrewClick,
  taskListComponent,
  className = "",
}: HeaderProps) {
  const { user } = useAuth()
  const router = useRouter()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  // Use useCallback to prevent function recreation on every render
  const handleLogout = useCallback(() => {
    // Remove localStorage data
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    localStorage.removeItem('authData')
    router.push('/login')
  }, [router])

  const defaultNavigationItems = [
    {
      label: "Block list",
      isActive: true,
      onClick: () => console.log("Block list clicked")
    },
    {
      label: "Crews & Task Template",
      icon: <User className="w-4 h-4 mr-2
                          2k:w-5 2k:h-5 2k:mr-3
                          3k:w-6 3k:h-6 3k:mr-4
                          4k:w-10 4k:h-10 4k:mr-5" />,
      isActive: false,
      onClick: () => router.push('/crews')
    }
  ]

  const finalNavigationItems = navigationItems.length > 0 ? navigationItems : defaultNavigationItems

  const renderContent = () => {
    switch (variant) {
      case "empty":
        return (
          <div className="flex items-center justify-between">
            {/* Left - Navigation only */}
            <div className="flex items-center space-x-6
                          2k:space-x-8
                          3k:space-x-10
                          4k:space-x-12">
              <div className="flex items-center space-x-4
                            2k:space-x-6
                            3k:space-x-8
                            4k:space-x-10">
                {finalNavigationItems.map((item, index) => (
                  <Button
                    key={index}
                    variant="ghost"
                    onClick={item.onClick}
                    className={`px-4 py-2 h-10 ${
                      item.isActive
                        ? "text-white hover:text-white hover:bg-transparent"
                        : "text-zinc-400 hover:text-white hover:bg-zinc-800"
                    }
                    2k:px-6 2k:py-3 2k:h-12 2k:text-lg
                    3k:px-8 3k:py-4 3k:h-14 3k:text-xl
                    4k:px-10 4k:py-5 4k:h-16 4k:text-2xl`}
                  >
                    {item.icon}
                    {item.label}
                  </Button>
                ))}
              </div>
            </div>

            {/* Right - User Avatar with Dropdown */}
            <div className="flex items-center space-x-4
                          2k:space-x-6
                          3k:space-x-8
                          4k:space-x-10">
              <div className="flex-1 max-w-md
                            2k:max-w-lg
                            3k:max-w-xl
                            4k:max-w-2xl">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-zinc-400 w-4 h-4
                                  2k:left-4 2k:w-5 2k:h-5
                                  3k:left-5 3k:w-6 3k:h-6
                                  4k:left-6 4k:w-10 4k:h-10" />
                  <Input
                    placeholder={searchPlaceholder}
                    value={searchValue}
                    onChange={(e) => onSearchChange?.(e.target.value)}
                    className="pl-10 bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-400 h-10
                            2k:pl-12 2k:h-12 2k:text-lg 2k:placeholder:text-lg
                            3k:pl-14 3k:h-14 3k:text-xl 3k:placeholder:text-xl
                            4k:pl-16 4k:h-16 4k:text-2xl 4k:placeholder:text-2xl"
                  />
                </div>
              </div>
              {primaryAction && (
                <Button
                  onClick={primaryAction.onClick}
                  className="bg-white text-black hover:bg-zinc-200 h-10 px-4
                            2k:h-12 2k:px-6 2k:text-lg
                            3k:h-14 3k:px-8 3k:text-xl
                            4k:h-16 4k:px-10 4k:text-2xl"
                >
                  {primaryAction.icon}
                  {primaryAction.label}
                </Button>
              )}
              <UserAvatar onLogout={handleLogout} />
            </div>
          </div>
        )

      case "list":
        return (
          <div className="flex items-center justify-between">
            {/* Left - Navigation */}
            <div className="flex items-center space-x-6
                          2k:space-x-8
                          3k:space-x-10
                          4k:space-x-12">
              <div className="flex items-center space-x-4
                            2k:space-x-6
                            3k:space-x-8
                            4k:space-x-10">
                {finalNavigationItems.map((item, index) => (
                  <Button
                    key={index}
                    variant="ghost"
                    onClick={item.onClick}
                    className={`px-4 py-2 h-10 ${
                      item.isActive
                        ? "text-white hover:text-white hover:bg-transparent"
                        : "text-zinc-400 hover:text-white hover:bg-zinc-800"
                    }
                    2k:px-6 2k:py-3 2k:h-12 2k:text-lg
                    3k:px-8 3k:py-4 3k:h-14 3k:text-xl
                    4k:px-10 4k:py-5 4k:h-16 4k:text-2xl`}
                  >
                    {item.icon}
                    {item.label}
                  </Button>
                ))}
              </div>
            </div>

            {/* Right - Search + Create Button + User */}
            <div className="flex items-center space-x-4
                          2k:space-x-6
                          3k:space-x-8
                          4k:space-x-10">
              <div className="flex-1 max-w-md
                            2k:max-w-lg
                            3k:max-w-xl
                            4k:max-w-2xl">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-zinc-400 w-4 h-4
                                  2k:left-4 2k:w-5 2k:h-5
                                  3k:left-5 3k:w-6 3k:h-6
                                  4k:left-6 4k:w-10 4k:h-10" />
                  <Input
                    placeholder={searchPlaceholder}
                    value={searchValue}
                    onChange={(e) => onSearchChange?.(e.target.value)}
                    className="pl-10 bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-400 h-10
                            2k:pl-12 2k:h-12 2k:text-lg 2k:placeholder:text-lg
                            3k:pl-14 3k:h-14 3k:text-xl 3k:placeholder:text-xl
                            4k:pl-16 4k:h-16 4k:text-2xl 4k:placeholder:text-2xl"
                  />
                </div>
              </div>
              {primaryAction && (
                <Button
                  onClick={primaryAction.onClick}
                  className="bg-white text-black hover:bg-zinc-200 h-10 px-4
                            2k:h-12 2k:px-6 2k:text-lg
                            3k:h-14 3k:px-8 3k:text-xl
                            4k:h-16 4k:px-10 4k:text-2xl"
                >
                  {primaryAction.icon}
                  {primaryAction.label}
                </Button>
              )}
              <UserAvatar onLogout={handleLogout} />
            </div>
          </div>
        )

      case "detail":
        return (
          <div className="flex items-center justify-between">
            {/* Left - Back button + Detail info + View Mode Toggle */}
            <div className="flex items-center space-x-4
                          2k:space-x-6
                          3k:space-x-8
                          4k:space-x-10">
              <Button
                variant="ghost"
                size="icon"
                onClick={onBack}
                className="text-white hover:bg-zinc-700 w-8 h-8
                          2k:w-10 2k:h-10
                          3k:w-12 3k:h-12
                          4k:w-20 4k:h-20"
              >
                <ArrowLeft className="w-4 h-4
                                    2k:w-5 2k:h-5
                                    3k:w-6 3k:h-6
                                    4k:w-10 4k:h-10" />
              </Button>
              
              <div className="flex items-center space-x-3
                            2k:space-x-4
                            3k:space-x-5
                            4k:space-x-6">
                {detailImage && (
                  <div className="w-10 h-10 rounded overflow-hidden
                                2k:w-12 2k:h-12 2k:rounded-lg
                                3k:w-14 3k:h-14 3k:rounded-xl
                                4k:w-16 4k:h-16 4k:rounded-2xl">
                    <img 
                      src={detailImage} 
                      alt={detailTitle}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div>
                  <h1 className="text-white font-semibold text-lg
                                2k:text-xl
                                3k:text-2xl
                                4k:text-3xl">
                    {detailTitle}
                  </h1>
                  {detailSubtitle && (
                    <p className="text-zinc-400 text-sm
                                2k:text-base
                                3k:text-lg
                                4k:text-xl">
                      {detailSubtitle}
                    </p>
                  )}
                </div>
              </div>

              {/* View Mode Toggle - Next to subtitle */}
              {viewMode && onViewModeChange && (
                <div className="bg-zinc-700 rounded-md p-1 flex items-center gap-2 ml-2">
                  <button
                    onClick={() => onViewModeChange('normal')}
                    className={`px-4 py-2 2k:px-5 2k:py-2.5 3k:px-6 3k:py-3 4k:px-8 4k:py-4 rounded-md text-sm 2k:text-base 3k:text-lg 4k:text-xl font-medium transition-all duration-200 ${
                      viewMode === 'normal'
                        ? 'bg-zinc-950 text-white'
                        : 'bg-zinc-700 text-zinc-400'
                    }`}
                  >
                    Normal View
                  </button>
                  
                  <button
                    onClick={() => onViewModeChange('overview')}
                    className={`px-4 py-2 2k:px-5 2k:py-2.5 3k:px-6 3k:py-3 4k:px-8 4k:py-4 rounded-md text-sm 2k:text-base 3k:text-lg 4k:text-xl font-medium transition-all duration-200 ${
                      viewMode === 'overview'
                        ? 'bg-zinc-950 text-white'
                        : 'bg-zinc-700 text-zinc-400'
                    }`}
                  >
                    Overview
                  </button>
                </div>
              )}
            </div>

            {/* Right - Controls and User Avatar */}
            <div className="flex items-center gap-4
                          2k:gap-6
                          3k:gap-8
                          4k:gap-10">
              {/* Chainage Mode Toggle */}
              {chainageMode && onChainageModeChange && (
                <div className="flex items-center">
                  <ChainageModeToggle mode={chainageMode} onModeChange={onChainageModeChange} />
                </div>
              )}

              {/* Crew Dropdown */}
              {crews.length > 0 && (
                <div className="flex items-center">
                  <CrewDropdown crews={crews} onCrewClick={onCrewClick} />
                </div>
              )}

              {/* Task List */}
              {taskListComponent && (
                <div className="flex items-center">
                  {taskListComponent}
                </div>
              )}

              {/* User Avatar */}
              <UserAvatar onLogout={handleLogout} />
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <header className={`bg-zinc-950 border-b border-zinc-800 ${className}`}>
      <div className="px-6 py-4
                    2k:px-8 2k:py-6
                    3k:px-10 3k:py-8
                    4k:px-12 4k:py-10">
        {renderContent()}
      </div>
    </header>
  )
}