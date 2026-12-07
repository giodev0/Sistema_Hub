// Usado apenas no build de demonstração (sem Firebase), para não embutir o SDK no HTML único.
export function initializeApp() { throw new Error('Firebase indisponível no build de demonstração.'); }
export function getAuth() { throw new Error('Firebase indisponível no build de demonstração.'); }
