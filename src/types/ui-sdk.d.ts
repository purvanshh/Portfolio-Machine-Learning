// CRA 5 pins TypeScript's moduleResolution to "node", which does not read
// package.json `exports`, so the subpath the liquid-glass menu imports has no
// types. Point it at the file its `exports` names.
declare module '@ui-sdk/react/menu' {
  export * from '@ui-sdk/react/dist/menu';
}

declare module '@ui-sdk/react/button' {
  export * from '@ui-sdk/react/dist/button';
}
