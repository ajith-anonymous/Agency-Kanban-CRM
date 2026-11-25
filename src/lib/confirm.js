import useCRMStore from '../store/useCRMStore';

/** In-app replacement for window.confirm (styled, keyboard friendly, works in sandboxed iframes). */
export const ask = (message, onYes, { label = 'Delete', danger = true } = {}) =>
  useCRMStore.setState({ confirmDialog: { message, onYes, label, danger } });
