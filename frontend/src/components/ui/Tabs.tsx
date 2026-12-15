"use client"

import { createContext, useContext, useState, ReactNode, HTMLAttributes } from "react"
import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

interface TabsContextType {
  activeTab: string
  setActiveTab: (tab: string) => void
}

const TabsContext = createContext<TabsContextType | null>(null)

interface TabsProps {
  children: ReactNode
  defaultValue?: string
  value?: string
  className?: string
  onChange?: (value: string) => void
}

export function Tabs({ children, defaultValue, value, className, onChange }: TabsProps) {
  const [internalValue, setInternalValue] = useState(value ?? defaultValue ?? "")
  const activeTab = value ?? internalValue

  const handleChange = (value: string) => {
    setInternalValue(value)
    onChange?.(value)
  }

  return (
    <TabsContext.Provider value={{ activeTab, setActiveTab: handleChange }}>
      <div className={twMerge("space-y-4", className)}>{children}</div>
    </TabsContext.Provider>
  )
}

interface TabsListProps extends HTMLAttributes<HTMLDivElement> {}

export function TabsList({ children, className, ...props }: TabsListProps) {
  return (
    <div
      {...props}
      className={twMerge(
        "inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground",
        className
      )}
      role="tablist"
    >
      {children}
    </div>
  )
}

interface TabsTriggerProps extends HTMLAttributes<HTMLButtonElement> {
  value: string
  disabled?: boolean
}

export function TabsTrigger({ value, disabled, children, className, ...props }: TabsTriggerProps) {
  const { activeTab, setActiveTab } = useContext(TabsContext)!
  
  return (
    <button
      {...props}
      role="tab"
      aria-selected={activeTab === value}
      aria-disabled={disabled}
      data-state={activeTab === value ? "active" : "inactive"}
      onClick={() => !disabled && setActiveTab(value)}
      className={twMerge(
        "inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
        activeTab === value
          ? "bg-background text-foreground shadow-sm"
          : "hover:bg-background/50 hover:text-foreground",
        className
      )}
    >
      {children}
    </button>
  )
}

interface TabsContentProps extends HTMLAttributes<HTMLDivElement> {
  value: string
}

export function TabsContent({ value, children, className, ...props }: TabsContentProps) {
  const { activeTab } = useContext(TabsContext)!
  
  if (activeTab !== value) return null
  
  return (
    <div
      {...props}
      role="tabpanel"
      className={twMerge("mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", className)}
    >
      {children}
    </div>
  )
}