export type WindowId =
  | 'about'
  | 'projects'
  | 'gallery'
  | 'hobbies'
  | 'academics'
  | 'terminal'
  | 'contact'
  | 'settings';

export interface WindowState {
  id: WindowId;
  title: string;
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  /** True while the Dock-targeted minimize animation is gliding before hiding. */
  isMinimizing?: boolean;
  /** True while the in-place close fade/scale animation is running before unmounting. */
  isClosing?: boolean;
  zIndex: number;
}

export type WindowMap = Record<WindowId, WindowState>;
