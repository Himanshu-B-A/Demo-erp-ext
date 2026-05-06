import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/theme/ThemeContext'

/**
 * Compact icon-button that flips between light and dark.
 * Hold-shift click cycles into 'system' to follow OS preference.
 */
export default function ThemeToggle({ className = '' }: { className?: string }) {
  const { resolved, setMode, toggle } = useTheme()
  const isDark = resolved === 'dark'

  function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    if (e.shiftKey) {
      setMode('system')
      return
    }
    toggle()
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode  ·  Shift+Click = System`}
      aria-label="Toggle color theme"
      className={
        'p-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-surface-800 transition-colors ' +
        className
      }
    >
      {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
    </button>
  )
}
