import { useEffect, useReducer, useRef } from 'react';
import { library } from '../library/store';

/** The logic side of a screen, the same contract as in the Atelier app template: a class with `state`, `setState`
 * and `renderVals()`, whose values fill the screen's markup. setState merges, like a React class component. */
export class DCLogic<S extends Record<string, any> = Record<string, any>> {
  props: Record<string, unknown>;
  state: S = {} as S;
  /** Set by useDC: re-renders the screen. */
  _update?: () => void;
  constructor(props?: Record<string, unknown>) { this.props = props || {}; }
  setState(patch: Partial<S> | ((state: S) => Partial<S> | null) | null, done?: () => void) {
    const next = typeof patch === 'function' ? patch(this.state) : patch;
    if (!next) return;
    this.state = { ...this.state, ...next };
    if ('sideShut' in next) saveSideShut(!!(next as Record<string, unknown>).sideShut);
    this._update?.();
    if (done) window.setTimeout(done, 0);
  }
  renderVals(): Record<string, any> { return {}; }
  componentDidMount?(): void;
  componentWillUnmount?(): void;
}

type LogicClass = new (props?: Record<string, unknown>) => DCLogic;

/** The sidebar is collapsed or open on every screen at once, and stays that way after a restart. */
const SIDE_KEY = 'asset-manager.side-collapsed';
function loadSideShut() { try { return localStorage.getItem(SIDE_KEY) === '1'; } catch { return false; } }
function saveSideShut(on: boolean) { try { localStorage.setItem(SIDE_KEY, on ? '1' : '0'); } catch { /* storage unavailable */ } }

/** Keeps one logic instance per mounted screen and returns its current values. */
export function useDC(Logic: LogicClass): Record<string, any> {
  const ref = useRef<DCLogic | null>(null);
  const [, force] = useReducer((n: number) => n + 1, 0);
  if (!ref.current) {
    const logic = new Logic({});
    logic.state = { ...(logic.state || {}), sideShut: loadSideShut() };
    ref.current = logic;
  }
  ref.current._update = force;
  useEffect(() => {
    const logic = ref.current!;
    logic._update = force;
    logic.componentDidMount?.();
    // Every screen shows something of the library (at least the menu), so it re-renders when the library changes.
    const stop = library.subscribe(force);
    return () => { stop(); logic._update = undefined; logic.componentWillUnmount?.(); };
  }, []);
  return ref.current.renderVals();
}
