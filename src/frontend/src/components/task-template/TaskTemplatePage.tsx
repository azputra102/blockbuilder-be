// components/task-template/TaskTemplatePage.tsx
"use client"

import { useRef, useState } from "react"
import { Plus, FolderSearch } from "lucide-react"
import { Header } from "@/components/layout/Header"
import { useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { getTaskTemplates } from "@/services/taskTemplateService"
import { Button } from "../ui/button"
import { cn } from "@/lib/utils"
import { ModalCreateTaskTemplate } from "./CreateTaskTemplate"
import { TaskTemplateTable } from "./TableTaskTemplate"
import { TaskTemplate } from "@/types/taskTemplate"
import { ModalEditTaskTemplate } from "./EditTaskTemplate"
import { ModalDeleteTaskTemplate } from "./DeleteTaskTemplate"
import { Input } from "../ui/input"

export function TaskTemplateComponent() {
  const router = useRouter();
  const headerRef = useRef<HTMLDivElement | null>(null);
  const navigationRef = useRef<HTMLDivElement | null>(null);
  const [showModalCreate, setShowModalCreate] = useState(false);
  const [showModalEdit, setShowModalEdit] = useState(false);
  const [showModalDelete, setShowModalDelete] = useState(false);
  const [selectedTaskTemplate, setSelectedTaskTemplate] = useState<TaskTemplate | null>(null);

  const navigationItems = [
    {
      label: "Crews",
      isActive: false,
      onClick: () => router.push("/crews")
    },
    {
      label: "Task Templates",
      isActive: true,
      onClick: () => router.push("/task-template")
    }
  ]

  const {
    data: fetchedTaskTemplates,
    isLoading: isFetchingTaskTemplate,
    error: taskTemplateFetchError
  } = useQuery({
    queryKey: ["task-templates"],
    queryFn: () => getTaskTemplates(),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  })

  const handleAddButton = () => {
    setShowModalCreate(true);
  }
  const handleEditButton = (task: TaskTemplate) => {
    setSelectedTaskTemplate(task);
    setShowModalEdit(true);
  }
  const handleDeleteButton = (task: TaskTemplate) => {
    setSelectedTaskTemplate(task);
    setShowModalDelete(true);
  }

  const [searchValue, setSearchValue] = useState("");
  const onSearchChange = (val: string) => {
    setSearchValue(val);
  }

  // Filter task templates based on search
  const filteredTaskTemplates = fetchedTaskTemplates?.filter(template =>
    template.name.toLowerCase().includes(searchValue.toLowerCase())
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

        {isFetchingTaskTemplate && (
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
              <div className="text-zinc-400 2k:text-base 3k:text-xl 4k:text-3xl">Loading task templates...</div>
              </div>
            </div>
          </div>
        )}

        {taskTemplateFetchError && (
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
                Error loading data: {taskTemplateFetchError?.message}
                </div>
              </div>
            </div>
          </div>
        )}

        {(!fetchedTaskTemplates || fetchedTaskTemplates.length === 0) && !isFetchingTaskTemplate && (
          <div
            className="flex flex-col justify-center bg-zinc-950 text-white overflow-hidden"
            style={{ 
              height: `calc(100vh - ${headerRef?.current?.offsetHeight || 0}px - ${navigationRef?.current?.offsetHeight || 0}px)`,
              minHeight: '400px'
            }}
          >
            <div className="flex flex-col items-center justify-center space-y-6 px-4">
              <div className="p-6 border-2 border-zinc-700 rounded-lg bg-zinc-900/50">
                <FolderSearch size={64} className="text-zinc-400" />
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
                Add new template
              </Button>
            </div>
          </div>
        )}

        {fetchedTaskTemplates && fetchedTaskTemplates.length > 0 && (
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
              Add new template
            </Button>
          </div>
          <div>
            <TaskTemplateTable
                dataList={filteredTaskTemplates}
              onEdit={handleEditButton}
              onDelete={handleDeleteButton}
            />
          </div>
        </div>
        )}

        <ModalCreateTaskTemplate
          isShow={showModalCreate}
          setIsShow={setShowModalCreate}
        />
        <ModalEditTaskTemplate
          data={selectedTaskTemplate}
          isShow={showModalEdit}
          setIsShow={setShowModalEdit}
        />
        <ModalDeleteTaskTemplate
          data={selectedTaskTemplate}
          isShow={showModalDelete}
          setIsShow={setShowModalDelete}
        />
      </main>
    </div>
  )
}