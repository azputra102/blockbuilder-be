"use client"

import { useRef, useState } from "react"
import { Users, Plus, FolderSearch } from "lucide-react"
import { Header } from "@/components/layout/Header"
import { useRouter } from "next/navigation"
import { Button } from "../ui/button"
import { cn } from "@/lib/utils"
import { ModalCreateCrew } from "./CreateCrew"
import { CrewTable } from "./TableCrew"
import { Crew } from "@/types/crew"
import { ModalEditCrew } from "./EditCrew"
import { ModalDeleteCrew } from "./DeleteCrew"
import { Input } from "../ui/input"
import { useCrews } from "@/hooks/useCrews"

export function CrewsComponent() {
  const router = useRouter();
  const headerRef = useRef<HTMLDivElement | null>(null);
  const navigationRef = useRef<HTMLDivElement | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showModalCreate, setShowModalCreate] = useState(false);
  const [showModalEdit, setShowModalEdit] = useState(false);
  const [showModalDelete, setShowModalDelete] = useState(false);
  const [selectedCrew, setSelectedCrew] = useState<Crew | null>(null);

  const navigationItems = [
    {
      label: "Crews",
      isActive: true,
      onClick: () => router.push("/crews")
    },
    {
      label: "Task Templates",
      isActive: false,
      onClick: () => router.push("/task-template")
    }
  ]

  const {
    data: fetchedCrews,
    isLoading: isFetchingCrews,
    error: crewFetchError
  } = useCrews();

  const handleAddButton = () => {
    setShowModalCreate(true);
  }
  const handleEditButton = (crew: Crew) => {
    setSelectedCrew(crew);
    setShowModalEdit(true);
  }
  const handleDeleteButton = (crew: Crew) => {
    setSelectedCrew(crew);
    setShowModalDelete(true);
  }

  const [searchValue, setSearchValue] = useState("");
  const onSearchChange = (val: string) => {
    setSearchValue(val);
  }

  // Filter crews based on search
  const filteredCrews = fetchedCrews?.filter(crew =>
    crew.name.toLowerCase().includes(searchValue.toLowerCase())
  ) || [];

  return (
    <div className="min-h-screen bg-gray-900">
      <div ref={headerRef}>
        <Header
          variant="detail"
          detailTitle="Crew & Task Template"
          onBack={() => router.push("/dashboard")}
        />
      </div>
      <main className="bg-zinc-950">
        <div className="border-b border-zinc-800 pl-16 py-2" ref={navigationRef}>
          <div className="w-fit flex p-1 rounded bg-zinc-800">
            {navigationItems.map(el => (
              <div
                key={el.label}
                onClick={el.onClick}
                className={cn(
                  "px-3.5 py-1 cursor-pointer",
                  el.isActive ? "bg-zinc-950 text-zinc-50 rounded" : " text-zinc-500"
                )}
              >
                {el.label}
              </div>
            ))}
          </div>
        </div>

        {isFetchingCrews && (
          <div
            className="flex flex-col bg-zinc-950 text-white overflow-hidden"
            style={{ 
              height: `calc(100vh - ${headerRef?.current?.offsetHeight || 0}px - ${navigationRef?.current?.offsetHeight || 0}px)`,
              minHeight: '400px'
            }}
          >
            <div className="flex items-center justify-center h-full">
              <div className="text-center space-y-4">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto"></div>
                <div className="text-zinc-400 2k:text-base 3k:text-xl 4k:text-3xl">Loading crews...</div>
              </div>
            </div>
          </div>
        )}

        {crewFetchError && (
          <div
            className="flex flex-col bg-zinc-950 text-white overflow-hidden"
            style={{ 
              height: `calc(100vh - ${headerRef?.current?.offsetHeight || 0}px - ${navigationRef?.current?.offsetHeight || 0}px)`,
              minHeight: '400px'
            }}
          >
            <div className="flex items-center justify-center h-full">
              <div className="text-center space-y-4">
                <div className="text-red-400 text-6xl">⚠️</div>
                <div className="text-red-400 text-lg">
                  Error loading data: {crewFetchError?.message}
                </div>
              </div>
            </div>
          </div>
        )}

        {(!fetchedCrews || fetchedCrews.length === 0) && !isFetchingCrews && (
          <div
            className="flex flex-col justify-center bg-zinc-950 text-white overflow-hidden"
            style={{ 
              height: `calc(100vh - ${headerRef?.current?.offsetHeight || 0}px - ${navigationRef?.current?.offsetHeight || 0}px)`,
              minHeight: '400px'
            }}
          >
            <div className="flex flex-col items-center justify-center space-y-6 px-4">
              <div className="p-6 border-2 border-zinc-700 rounded-lg bg-zinc-900/50">
                <Users size={64} className="text-zinc-400" />
              </div>
              <div className="text-center space-y-2">
                <p className="text-2xl font-medium text-white">
                  No crews yet
                </p>
                <p className="text-zinc-400 text-sm">
                  Create your first crew to get started
                </p>
              </div>
              <Button
                onClick={handleAddButton}
                className={`
                  bg-white text-black hover:bg-gray-200 !px-6 rounded-md font-medium
                  text-sm 2k:text-base 3k:text-lg 4k:text-xl
                  py-3 2k:py-4 3k:py-5 4k:py-6
                  h-12 2k:h-14 3k:h-16 4k:h-18
                  disabled:opacity-50 disabled:cursor-not-allowed
                  transition-all duration-200 hover:scale-105
                `}
              >
                <Plus className="w-5 h-5 mr-2" />
                Add new crew
              </Button>
            </div>
          </div>
        )}

        {fetchedCrews && fetchedCrews.length > 0 && (
          <div
            className="px-10"
            style={{
              minHeight: `calc(100vh - ${headerRef?.current?.offsetHeight || 0}px - ${navigationRef?.current?.offsetHeight || 0}px)`
            }}
          >
            <div className="flex justify-between items-center pt-5 pb-3">
              <div className="relative">
                <Input
                  placeholder="Search..."
                  value={searchValue}
                  onChange={(e) => onSearchChange?.(e.target.value)}
                  className="bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-400 h-10
                          2k:h-12 2k:text-lg 2k:placeholder:text-lg
                          3k:h-14 3k:text-xl 3k:placeholder:text-xl
                          4k:h-16 4k:text-2xl 4k:placeholder:text-2xl"
                />
              </div>
              <Button
                onClick={handleAddButton}
                className={`
                  bg-white text-black hover:bg-gray-200 !px-4 rounded-md
                  text-sm 2k:text-base 3k:text-lg 4k:text-xl
                  py-2 2k:py-3 3k:py-4 4k:py-5
                  h-10 2k:h-12 3k:h-14 4k:h-16
                  disabled:opacity-50 disabled:cursor-not-allowed
                `}
              >
                <Plus className="w-4" />
                Add new crew
              </Button>
            </div>
            <div>
              <CrewTable
                dataList={filteredCrews}
                onEdit={handleEditButton}
                onDelete={handleDeleteButton}
              />
            </div>
          </div>
        )}

        <ModalCreateCrew
          isShow={showModalCreate}
          setIsShow={setShowModalCreate}
        />
        <ModalEditCrew
          data={selectedCrew}
          isShow={showModalEdit}
          setIsShow={setShowModalEdit}
        />
        <ModalDeleteCrew
          data={selectedCrew}
          isShow={showModalDelete}
          setIsShow={setShowModalDelete}
        />
      </main>
    </div>
  )
}