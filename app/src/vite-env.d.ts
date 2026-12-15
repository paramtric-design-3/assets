/// <reference types="vite/client" />
declare module '*.logic.js' {
  import type { DCLogic } from './dc/runtime';
  const Logic: new (props?: Record<string, unknown>) => DCLogic;
  export default Logic;
}
