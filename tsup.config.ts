import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["./src/app/index.ts"], // Solo el entry point principal
  format: ["cjs", "esm"], // Build for commonJS and ESmodules
  dts: false, // Deshabilitado temporalmente (proyecto no es librería)
  splitting: false,
  sourcemap: true,
  clean: true,
  noExternal: ["node-forge"], // Incluir node-forge en el bundle
});
