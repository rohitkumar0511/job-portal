import {
  IconBellRinging2Filled,
  IconBriefcase2,
  IconLogout,
  IconMenu2,
  IconMoon,
  IconSettingsFilled,
  IconSun,
} from "@tabler/icons-react";
import { Avatar } from "@mantine/core";
import type { CurrentUser } from "../services/api";

type HeaderProps = {
  isDarkMode: boolean;
  onToggleTheme: () => void;
  user: CurrentUser;
  onLogout: () => void;
};

const roleLabels = {
  JOB_SEEKER: "Job Seeker",
  RECRUITER: "Recruiter",
  ADMIN: "Admin",
};

const Header = ({ isDarkMode, onToggleTheme, user, onLogout }: HeaderProps) => {
  return (
    <header className="sticky top-0 z-30 border-b border-emerald-950/10 bg-white/85 text-slate-950 shadow-sm shadow-emerald-950/5 backdrop-blur-xl transition-colors dark:border-emerald-400/10 dark:bg-slate-950/85 dark:text-slate-50">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-8">
      <div className="flex items-center gap-2">
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-[#1bc71e] to-[#127917] text-white shadow-lg shadow-emerald-700/25">
          <IconBriefcase2 size={24} />
        </div>
        <div>
          <div className="text-xl font-black leading-tight tracking-tight">HireNest</div>
          <div className="text-xs font-bold uppercase tracking-wide text-[#127917] dark:text-[#a3f6a0]">Career intelligence</div>
        </div>
      </div>
      <nav className="hidden items-center gap-1 rounded-full border border-emerald-950/10 bg-[#eafde8]/70 p-1 text-sm font-bold text-slate-700 shadow-inner dark:border-emerald-400/10 dark:bg-emerald-500/10 dark:text-slate-200 lg:flex">
        <a className="rounded-full px-4 py-2 transition hover:bg-white hover:text-[#127917] hover:shadow-sm dark:hover:bg-slate-900 dark:hover:text-[#a3f6a0]" href="#jobs">Find Jobs</a>
        {(user.role === "RECRUITER" || user.role === "ADMIN") && (
          <a className="rounded-full px-4 py-2 transition hover:bg-white hover:text-[#127917] hover:shadow-sm dark:hover:bg-slate-900 dark:hover:text-[#a3f6a0]" href="#post-job">Post Job</a>
        )}
        {(user.role === "JOB_SEEKER" || user.role === "ADMIN") && (
          <a className="rounded-full px-4 py-2 transition hover:bg-white hover:text-[#127917] hover:shadow-sm dark:hover:bg-slate-900 dark:hover:text-[#a3f6a0]" href="#applications">Apply</a>
        )}
        <a className="rounded-full px-4 py-2 transition hover:bg-white hover:text-[#127917] hover:shadow-sm dark:hover:bg-slate-900 dark:hover:text-[#a3f6a0]" href="#about">About</a>
      </nav>
      <div className="flex items-center gap-3">
        <button
          className="grid h-10 w-10 place-items-center rounded-2xl border border-emerald-950/10 bg-white text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:border-[#6aee68] hover:text-[#127917] dark:border-emerald-400/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-[#6aee68] dark:hover:text-[#a3f6a0]"
          title={isDarkMode ? "Switch to day mode" : "Switch to night mode"}
          onClick={onToggleTheme}
        >
          {isDarkMode ? <IconSun size={20} /> : <IconMoon size={20} />}
        </button>
        <button className="hidden h-10 w-10 place-items-center rounded-2xl border border-emerald-950/10 bg-white text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:border-[#6aee68] hover:text-[#127917] dark:border-emerald-400/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-[#6aee68] dark:hover:text-[#a3f6a0] md:grid" title="Notifications">
          <IconBellRinging2Filled size={20} />
        </button>
        <div className="hidden items-center gap-3 rounded-full border border-emerald-950/10 bg-white py-1 pl-3 pr-1 shadow-sm dark:border-emerald-400/10 dark:bg-slate-900 md:flex">
          <div className="text-right">
            <div className="text-sm font-black">{user.name}</div>
            <div className="text-xs font-bold text-[#127917] dark:text-[#a3f6a0]">{roleLabels[user.role]}</div>
          </div>
          <Avatar color="green" radius="xl" variant="filled">{user.name.split(" ").map((part) => part[0]).join("").slice(0, 2)}</Avatar>
        </div>
        <button className="hidden h-10 w-10 place-items-center rounded-2xl border border-emerald-950/10 bg-white text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:border-[#6aee68] hover:text-[#127917] dark:border-emerald-400/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-[#6aee68] dark:hover:text-[#a3f6a0] md:grid" title="Settings">
          <IconSettingsFilled size={20} />
        </button>
        <button className="grid h-10 w-10 place-items-center rounded-2xl border border-rose-100 bg-white text-slate-600 shadow-sm transition hover:-translate-y-0.5 hover:border-rose-300 hover:text-rose-700 dark:border-rose-500/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-rose-500 dark:hover:text-rose-300" title="Logout" onClick={onLogout}>
          <IconLogout size={20} />
        </button>
        <button className="grid h-10 w-10 place-items-center rounded-2xl border border-emerald-950/10 bg-white text-slate-600 dark:border-emerald-400/10 dark:bg-slate-900 dark:text-slate-300 lg:hidden" title="Menu">
          <IconMenu2 size={22} />
        </button>
      </div>
      </div>
    </header>
  );
};
export default Header;
