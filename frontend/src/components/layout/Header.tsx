"use client";

import { Menu, Search } from "lucide-react";

import { Button } from "@/components/ui/button";

interface HeaderProps {
  onMenuClick: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-white px-4 md:px-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="md:hidden" onClick={onMenuClick} aria-label="Open navigation">
          <Menu className="h-5 w-5" />
        </Button>
        <div>
          <p className="text-sm font-medium text-slate-950">Resume Workspace</p>
          <p className="hidden text-xs text-slate-500 sm:block">Candidates, profiles, and ATS-ready resumes</p>
        </div>
      </div>
      <div className="hidden w-72 items-center gap-2 rounded-md border bg-slate-50 px-3 py-2 text-sm text-slate-500 lg:flex">
        <Search className="h-4 w-4" aria-hidden="true" />
        <span>Search workspace</span>
      </div>
    </header>
  );
}
