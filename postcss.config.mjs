// Tailwind CSS v4 runs as a PostCSS plugin. Theme values (design tokens, FND-5)
// live in src/app/globals.css under @theme, so there is no tailwind.config file.
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
