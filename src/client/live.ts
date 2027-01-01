/**
 * 页面活性门（v0.10.46 GPU 治理）：存在体的无限动画与客户端轮询只在「页面活着」时运行。
 *
 * 为什么（2027-01-01 实测定案，dsh-desktop 仓 gpu-idle-rendering-bisect）：存在体常驻
 * shell.overlay（任何页面右下角呼吸），其 4 条 infinite CSS 动画让 dsh 页面空闲时仍持续
 * 合成——渲染进程与 GPU 进程各占 10–16% 单核，DWM 再叠一层全窗重合成；最小化/托盘隐藏/
 * 切后台标签页全都在烧。活性判定与 P1.5 活动传感器同源：document.visibilityState
 * （最小化/托盘/后台标签 = 不可见）+ document.hasFocus()（窗口被其他窗口盖住时失焦）。
 * 任一不满足即「不活」：动画暂停、轮询停摆；用户回来（聚焦/还原）立刻恢复，体感无感。
 */
import { useEffect, useState } from 'react'

function computeLive(): boolean {
  return document.visibilityState === 'visible' && document.hasFocus()
}

/** 页面活性（可见且持焦点）。隐藏/失焦时为 false——调用方据此暂停动画与轮询，回来自动恢复。 */
export function useLive(): boolean {
  const [live, setLive] = useState(computeLive)
  useEffect(() => {
    const update = (): void => setLive(computeLive())
    document.addEventListener('visibilitychange', update)
    window.addEventListener('focus', update)
    window.addEventListener('blur', update)
    return () => {
      document.removeEventListener('visibilitychange', update)
      window.removeEventListener('focus', update)
      window.removeEventListener('blur', update)
    }
  }, [])
  return live
}

/** 用户声明了减少动态效果（系统级辅助功能，罕见中途切换；每次渲染重读，读到即生效）。 */
export function prefersReducedMotion(): boolean {
  try {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch { return false }
}
